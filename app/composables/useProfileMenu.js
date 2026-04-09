export const useProfileMenu = () => {
  const authStore = useAuthStore();

  const handleLogout = () => {
    authStore.logout();
  };

  const profileItems = [
    [
      {
        label: 'Profile',
        icon: 'i-lucide-user',
        to: '/admin/profile',
      },
    ],
    [
      {
        label: 'Logout',
        icon: 'i-lucide-log-out',
        onSelect: handleLogout,
      },
    ],
  ];

  return {
    profileItems,
  };
};
