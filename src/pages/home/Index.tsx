import HeroSlider from '@/components/HeroSlider';
import Categories from '@/components/Categories';
import Stats from '@/components/Stats';
import HowItWorks from '@/components/HowItWorks';
import FeaturedProjects from '@/components/FeaturedProjects';
import Testimonials from '@/components/Testimonials';
import Footer from '@/components/Footer';
import DarkHeroSlider from '@/components/dark/HeroSlider';
import DarkCategories from '@/components/dark/Categories';
import DarkStats from '@/components/dark/Stats';
import DarkHowItWorks from '@/components/dark/HowItWorks';
import DarkFeaturedProjects from '@/components/dark/FeaturedProjects';
import DarkTestimonials from '@/components/dark/Testimonials';
import DarkFooter from '@/components/dark/Footer';
import { useTheme } from '@/components/ThemeProvider';
import { useAuth } from '@/components/AuthProvider';
import { useNavigate } from 'react-router-dom';

export default function Index() {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const { requireAuth, role } = useAuth();
  const isDark = theme === 'dark';

  const handlePostOrder = () => {
    if (!requireAuth('размещения заказа')) return;
    navigate('/orders?action=create');
  };

  const handleFindWork = () => {
    if (!requireAuth('поиска работы')) return;
    navigate('/orders?action=find');
  };

  return (
    <div className="min-h-screen bg-background">
      <main className="pt-16">
        {isDark ? (
          <DarkHeroSlider onPrimaryAction={handlePostOrder} onSecondaryAction={handleFindWork} />
        ) : (
          <HeroSlider onPrimaryAction={handlePostOrder} onSecondaryAction={handleFindWork} />
        )}
        {isDark ? <DarkCategories /> : <Categories />}
        {isDark ? <DarkStats /> : <Stats />}
        {isDark ? <DarkHowItWorks /> : <HowItWorks />}
        {isDark ? <DarkFeaturedProjects /> : <FeaturedProjects />}
        {isDark ? (
          <DarkTestimonials onPrimaryAction={handlePostOrder} onSecondaryAction={handleFindWork} />
        ) : (
          <Testimonials onPrimaryAction={handlePostOrder} onSecondaryAction={handleFindWork} />
        )}
      </main>
      {isDark ? <DarkFooter /> : <Footer />}
    </div>
  );
}
