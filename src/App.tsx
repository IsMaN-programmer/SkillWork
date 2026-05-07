import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { OrdersProvider } from "@/components/OrdersProvider";
import { ChatProvider } from "@/components/ChatProvider";
import { PortfolioProvider } from "@/components/PortfolioProvider";
import { UserSettingsProvider } from "@/components/UserSettingsProvider";
import { StatisticsProvider } from "@/components/StatisticsProvider";
import Header from "@/components/Header";
import Index from "./pages/home/Index";
import NotFound from "./pages/not-found/Index";
import SectionPage from "./pages/sections/SectionPage";
import OrdersPage from "./pages/orders/Index";
import ProjectsPage from "./pages/projects/Index";
import ChatPage from "./pages/chat/Index";
import PortfolioPage from "./pages/portfolio/Index";
import SettingsPage from "./pages/settings/Index";
import ProfilePage from "./pages/profile/Index";
import InfoPage from "./pages/info/Index";
import AdminPage from "./pages/admin/Index";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AuthProvider>
        <UserSettingsProvider>
          <OrdersProvider>
            <PortfolioProvider>
              <StatisticsProvider>
                <ChatProvider>
                  <TooltipProvider>
                    <Toaster />
                    <Sonner />
                    <HashRouter>
                      <Header />
                      <Routes>
                        <Route path="/" element={<Index />} />
                        <Route path="/projects" element={<ProjectsPage />} />
                        <Route path="/orders" element={<OrdersPage />} />
                        <Route path="/portfolio" element={<PortfolioPage />} />
                        <Route path="/chat" element={<ChatPage />} />
                        <Route path="/profile" element={<ProfilePage />} />
                        <Route path="/profile/:userId" element={<ProfilePage />} />
                        <Route path="/settings" element={<SettingsPage />} />
                        <Route path="/info/:slug" element={<InfoPage />} />
                        <Route path="/admin" element={<AdminPage />} />
                        <Route
                          path="/help"
                          element={<SectionPage title="Помощь" description="Справка и ответы на основные вопросы." />}
                        />
                        <Route path="/post-order" element={<Navigate to="/orders?action=create" replace />} />
                        <Route path="/find-work" element={<Navigate to="/orders?action=find" replace />} />
                        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </HashRouter>
                  </TooltipProvider>
                </ChatProvider>
              </StatisticsProvider>
            </PortfolioProvider>
          </OrdersProvider>
        </UserSettingsProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
