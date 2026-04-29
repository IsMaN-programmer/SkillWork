import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export interface StatisticsData {
  userId: string;
  offersSubmitted: number;
  ordersCreated: number;
  profileViews: number;
  profileViewedBy?: string[];
  activityByDate: Record<string, number>; // date -> count
}

interface StatisticsContextType {
  statistics: Record<string, StatisticsData>;
  getStatistics: (userId: string) => StatisticsData;
  incrementOffers: (userId: string) => void;
  incrementOrders: (userId: string) => void;
  incrementProfileViews: (userId: string, viewerId: string) => void;
  syncUserActivity: (userId: string, ordersCreated: number, offersSubmitted: number) => void;
  clearStatistics: (userId: string) => void;
}

const STATISTICS_KEY = 'skillwork.local.statistics';

const StatisticsContext = createContext<StatisticsContextType | undefined>(undefined);

function readStatistics(): Record<string, StatisticsData> {
  try {
    const raw = localStorage.getItem(STATISTICS_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function writeStatistics(stats: Record<string, StatisticsData>): void {
  try {
    localStorage.setItem(STATISTICS_KEY, JSON.stringify(stats));
  } catch {
    // Handle silently
  }
}

export function StatisticsProvider({ children }: { children: React.ReactNode }) {
  const [statistics, setStatistics] = useState<Record<string, StatisticsData>>(() => readStatistics());

  useEffect(() => {
    writeStatistics(statistics);
  }, [statistics]);

  const getStatistics = (userId: string): StatisticsData => {
    return statistics[userId] || {
      userId,
      offersSubmitted: 0,
      ordersCreated: 0,
      profileViews: 0,
      activityByDate: {},
    };
  };

  const incrementOffers = (userId: string) => {
    const today = new Date().toISOString().split('T')[0];
    setStatistics((prev) => {
      const current = prev[userId] || getStatistics(userId);
      return {
        ...prev,
        [userId]: {
          ...current,
          offersSubmitted: current.offersSubmitted + 1,
          activityByDate: {
            ...current.activityByDate,
            [today]: (current.activityByDate[today] || 0) + 1,
          },
        },
      };
    });
  };

  const incrementOrders = (userId: string) => {
    const today = new Date().toISOString().split('T')[0];
    setStatistics((prev) => {
      const current = prev[userId] || getStatistics(userId);
      return {
        ...prev,
        [userId]: {
          ...current,
          ordersCreated: current.ordersCreated + 1,
          activityByDate: {
            ...current.activityByDate,
            [today]: (current.activityByDate[today] || 0) + 1,
          },
        },
      };
    });
  };

  const incrementProfileViews = (userId: string, viewerId: string) => {
    if (!viewerId || viewerId === userId) return;

    setStatistics((prev) => {
      const current = prev[userId] || getStatistics(userId);
      const viewedBy = current.profileViewedBy || [];
      if (viewedBy.includes(viewerId)) return prev;

      return {
        ...prev,
        [userId]: {
          ...current,
          profileViews: current.profileViews + 1,
          profileViewedBy: [...viewedBy, viewerId],
        },
      };
    });
  };

  const syncUserActivity = (userId: string, ordersCreated: number, offersSubmitted: number) => {
    const today = new Date().toISOString().split('T')[0];
    setStatistics((prev) => {
      const current = prev[userId] || getStatistics(userId);
      const nextOrders = Math.max(current.ordersCreated, ordersCreated);
      const nextOffers = Math.max(current.offersSubmitted, offersSubmitted);
      const activityCount = nextOrders + nextOffers;

      if (
        current.ordersCreated === nextOrders &&
        current.offersSubmitted === nextOffers &&
        (activityCount === 0 || current.activityByDate[today] === activityCount)
      ) {
        return prev;
      }

      return {
        ...prev,
        [userId]: {
          ...current,
          ordersCreated: nextOrders,
          offersSubmitted: nextOffers,
          activityByDate: activityCount > 0
            ? {
                ...current.activityByDate,
                [today]: Math.max(current.activityByDate[today] || 0, activityCount),
              }
            : current.activityByDate,
        },
      };
    });
  };


  const clearStatistics = (userId: string) => {
    setStatistics((prev) => {
      const { [userId]: _removed, ...rest } = prev;
      return rest;
    });
  };

  const value = useMemo(
    () => ({
      statistics,
      getStatistics,
      incrementOffers,
      incrementOrders,
      incrementProfileViews,
      syncUserActivity,
      clearStatistics,
    }),
    [statistics]
  );

  return <StatisticsContext.Provider value={value}>{children}</StatisticsContext.Provider>;
}

export function useStatistics() {
  const context = useContext(StatisticsContext);
  if (!context) {
    throw new Error('useStatistics must be used within StatisticsProvider');
  }
  return context;
}
