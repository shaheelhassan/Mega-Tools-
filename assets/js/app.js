const App = (() => {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  const toggleBtns = document.querySelectorAll('.toggle-btn');
  const railToggleBtn = document.getElementById('sidebarRailToggle');
  const navItems = document.querySelectorAll('.nav-item[data-page]');
  const pageViews = document.querySelectorAll('.page-view');
  const pageTitle = document.getElementById('pageTitle');
  const breadcrumbRoot = document.getElementById('breadcrumbRoot');
  const statusPageLabel = document.getElementById('statusPageLabel');

  let isCollapsed = false;
  let isMobile = window.innerWidth < 992;

  function isMobileView() {
    return window.innerWidth < 992;
  }

  function openSidebar() {
    if (isMobileView()) {
      sidebar.classList.add('mobile-open');
      overlay.classList.add('active');
      document.body.style.overflow = 'hidden';
    } else {
      sidebar.classList.remove('collapsed');
      isCollapsed = false;
    }
  }

  function closeSidebar() {
    if (isMobileView()) {
      sidebar.classList.remove('mobile-open');
      overlay.classList.remove('active');
      document.body.style.overflow = '';
    } else {
      sidebar.classList.add('collapsed');
      isCollapsed = true;
    }
  }

  function toggleSidebar() {
    if (isMobileView()) {
      if (sidebar.classList.contains('mobile-open')) {
        closeSidebar();
      } else {
        openSidebar();
      }
    } else {
      if (isCollapsed) {
        openSidebar();
      } else {
        closeSidebar();
      }
    }
  }

  function navigateTo(page, label) {
    pageViews.forEach(v => v.classList.remove('active'));
    const target = document.getElementById('page-' + page);
    if (target) target.classList.add('active');

    navItems.forEach(item => item.classList.remove('active'));
    const activeNav = document.querySelector(`.nav-item[data-page="${page}"]`);
    if (activeNav) activeNav.classList.add('active');

    pageTitle.textContent = label;
    breadcrumbRoot.textContent = label;
    if (statusPageLabel) statusPageLabel.textContent = label;

    if (isMobileView()) closeSidebar();
  }

  function init() {
    toggleBtns.forEach(btn => {
      btn.addEventListener('click', toggleSidebar);
    });

    if (railToggleBtn) railToggleBtn.addEventListener('click', toggleSidebar);

    overlay.addEventListener('click', closeSidebar);

    const logo = document.querySelector('.sidebar-logo');
    if (logo) {
      logo.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo('home', 'Dashboard');
      });
    }

    navItems.forEach(item => {
      item.addEventListener('click', () => {
        const page = item.dataset.page;
        const label = item.dataset.label || page;
        navigateTo(page, label);
      });
    });

    document.querySelectorAll('.kpi-card').forEach(card => {
      card.addEventListener('click', () => {
        navigateTo(card.dataset.nav, card.dataset.label || card.dataset.nav);
      });
    });

    window.addEventListener('resize', () => {
      const mobile = isMobileView();
      if (!mobile && isMobile) {
        sidebar.classList.remove('mobile-open');
        overlay.classList.remove('active');
        document.body.style.overflow = '';
        if (isCollapsed) sidebar.classList.add('collapsed');
      }
      isMobile = mobile;
    });

    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
      themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('light-mode');
        const icon = themeToggle.querySelector('i');
        if (document.body.classList.contains('light-mode')) {
          icon.className = 'fi fi-rr-sun';
        } else {
          icon.className = 'fi fi-rr-moon';
        }
      });
    }

    navigateTo('home', 'Dashboard');
  }

  return { init, navigateTo };
})();

document.addEventListener('DOMContentLoaded', App.init);
