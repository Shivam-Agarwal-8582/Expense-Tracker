import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarDays,
  Edit2,
  KeyRound,
  LogOut,
  Moon,
  Palette,
  Plus,
  Save,
  Sun,
  Target,
  Trash2,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useCategories } from '../context/CategoryContext';
import { authService } from '../services/authService';
import {
  DEFAULT_NOTIFICATION_PREFS,
  notificationService,
} from '../services/notificationService';
import {
  CATEGORY_COLOR_OPTIONS,
  CATEGORY_ICON_OPTIONS,
  CURRENCIES,
} from '../utils/constants';
import { CategoryIcon } from '../components/CategoryIcon';
import { ConfirmDialog } from '../components/ConfirmDialog';

export const SettingsPage = () => {
  const { user, updateUserProfile, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { categories, addCategory, editCategory, removeCategory } = useCategories();
  const navigate = useNavigate();

  // Profile state
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currency, setCurrency] = useState(user?.currency || 'INR');
  const [savingProfile, setSavingProfile] = useState(false);

  // Password state
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [savingPw, setSavingPw] = useState(false);

  // Category state
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('Tag');
  const [catColor, setCatColor] = useState(CATEGORY_COLOR_OPTIONS[0]);
  const [editingCatId, setEditingCatId] = useState(null);
  const [savingCat, setSavingCat] = useState(false);
  const [deletingCat, setDeletingCat] = useState(null);
  const [deletingCatLoading, setDeletingCatLoading] = useState(false);

  // Optional notifications state
  const [notifPrefs, setNotifPrefs] = useState(DEFAULT_NOTIFICATION_PREFS);

  useEffect(() => {
    notificationService.getPreferences().then(setNotifPrefs);
  }, []);

  const handleToggleNotif = async (key) => {
    const nextVal = !notifPrefs[key];
    if (nextVal) {
      const perm = await notificationService.requestPermissionIfNeeded();
      if (perm === 'denied') {
        toast.error('Notifications are blocked in your device/browser settings');
        return;
      }
    }
    const next = { ...notifPrefs, [key]: nextVal };
    setNotifPrefs(next);
    await notificationService.savePreferences(next);
    toast.success('Notification preference saved');
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error('Name and email are required');
      return;
    }
    setSavingProfile(true);
    try {
      await updateUserProfile({
        name: name.trim(),
        email: email.trim(),
        currency,
      });
      toast.success('Profile & currency updated');
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleThemeChange = async (nextTheme) => {
    setTheme(nextTheme);
    try {
      await updateUserProfile({ theme: nextTheme });
      toast.success(`Switched to ${nextTheme} theme`);
    } catch {
      // silent
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!pwForm.currentPassword || !pwForm.newPassword || !pwForm.confirmNewPassword) {
      toast.error('All password fields are required');
      return;
    }
    if (pwForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmNewPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setSavingPw(true);
    try {
      await authService.changePassword(pwForm);
      setPwForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      toast.success('Password changed successfully');
    } catch (err) {
      toast.error(err.message || 'Failed to change password');
    } finally {
      setSavingPw(false);
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) {
      toast.error('Category name is required');
      return;
    }
    setSavingCat(true);
    try {
      if (editingCatId) {
        await editCategory(editingCatId, {
          name: catName.trim(),
          icon: catIcon,
          color: catColor,
        });
        toast.success('Category updated');
      } else {
        await addCategory({
          name: catName.trim(),
          icon: catIcon,
          color: catColor,
        });
        toast.success('Custom category added');
      }
      setCatName('');
      setCatIcon('Tag');
      setCatColor(CATEGORY_COLOR_OPTIONS[0]);
      setEditingCatId(null);
    } catch (err) {
      toast.error(err.message || 'Could not save category');
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCatConfirm = async () => {
    if (!deletingCat) return;
    setDeletingCatLoading(true);
    try {
      await removeCategory(deletingCat._id);
      toast.success('Category deleted');
      setDeletingCat(null);
    } catch (err) {
      toast.error(err.message || 'Cannot delete category');
    } finally {
      setDeletingCatLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/login');
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile & Currency */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-card space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <User className="w-5 h-5 text-primary" />
            <h2 className="text-base font-bold text-navy dark:text-white">
              Profile &amp; Currency
            </h2>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Preferred Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.symbol} — {c.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-700 text-white text-sm font-semibold disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        {/* Password & Appearance */}
        <div className="space-y-6">
          <form
            onSubmit={handleChangePassword}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-card space-y-4"
          >
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
              <KeyRound className="w-5 h-5 text-secondary" />
              <h2 className="text-base font-bold text-navy dark:text-white">
                Change Password
              </h2>
            </div>

            <input
              type="password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              placeholder="Current password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white"
            />
            <input
              type="password"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              placeholder="New password (min 6 characters)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white"
            />
            <input
              type="password"
              value={pwForm.confirmNewPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmNewPassword: e.target.value })}
              placeholder="Confirm new password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white"
            />

            <button
              type="submit"
              disabled={savingPw}
              className="px-4 py-2.5 rounded-xl bg-navy dark:bg-slate-700 hover:opacity-90 text-white text-sm font-semibold disabled:opacity-60"
            >
              {savingPw ? 'Updating...' : 'Update Password'}
            </button>
          </form>

          {/* Theme & Logout */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-navy dark:text-white">
                  Appearance Theme
                </h3>
                <p className="text-xs text-muted dark:text-slate-400">
                  Switch between clean Light mode and Dark mode
                </p>
              </div>
              <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-1 bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => handleThemeChange('light')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    theme === 'light'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-muted'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => handleThemeChange('dark')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    theme === 'dark'
                      ? 'bg-slate-900 text-indigo-400 shadow-sm'
                      : 'text-muted'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  Dark
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-muted dark:text-slate-400">
                Sign out from your current session
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-danger bg-red-50 dark:bg-red-950/40 hover:bg-red-100"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile quick links to Budgets & Calendar + Optional Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-card space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Bell className="w-5 h-5 text-primary" />
            <div>
              <h2 className="text-base font-bold text-navy dark:text-white">
                Notifications &amp; Reminders
              </h2>
              <p className="text-xs text-muted dark:text-slate-400">
                Optional alerts (requires permission; ready for FCM on Android)
              </p>
            </div>
          </div>

          {[
            { key: 'budgetAlerts', label: 'Budget alerts (approaching or exceeded)' },
            { key: 'dailyReminder', label: 'Daily expense reminder' },
            { key: 'monthlySummary', label: 'Monthly financial summary' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between gap-3 py-2 cursor-pointer"
            >
              <span className="text-sm text-navy dark:text-slate-200">{item.label}</span>
              <input
                type="checkbox"
                checked={notifPrefs[item.key]}
                onChange={() => handleToggleNotif(item.key)}
                className="w-5 h-5 rounded accent-primary"
              />
            </label>
          ))}
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-card space-y-3">
          <h2 className="text-base font-bold text-navy dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
            Financial Tools
          </h2>
          <Link
            to="/budgets"
            className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-primary-50 dark:hover:bg-slate-800 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Target className="w-5 h-5 text-primary" />
              <div>
                <p className="text-sm font-semibold text-navy dark:text-white">
                  Monthly Budgets
                </p>
                <p className="text-xs text-muted dark:text-slate-400">
                  Set overall &amp; category spending limits
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-primary">Open →</span>
          </Link>

          <Link
            to="/calendar"
            className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-primary-50 dark:hover:bg-slate-800 transition-colors"
          >
            <div className="flex items-center gap-3">
              <CalendarDays className="w-5 h-5 text-secondary" />
              <div>
                <p className="text-sm font-semibold text-navy dark:text-white">
                  Expense Calendar
                </p>
                <p className="text-xs text-muted dark:text-slate-400">
                  Browse &amp; add expenses by calendar date
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-primary">Open →</span>
          </Link>
        </div>
      </div>

      {/* Category Management */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-card space-y-5">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <Palette className="w-5 h-5 text-primary" />
          <div>
            <h2 className="text-base font-bold text-navy dark:text-white">
              Manage Expense Categories
            </h2>
            <p className="text-xs text-muted dark:text-slate-400">
              Create custom categories or customize icons and colors
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveCategory} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {editingCatId ? 'Edit Category Name' : 'New Category Name'}
            </label>
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="e.g. Subscriptions, Pet Care"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Icon
            </label>
            <select
              value={catIcon}
              onChange={(e) => setCatIcon(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white"
            >
              {CATEGORY_ICON_OPTIONS.map((ic) => (
                <option key={ic} value={ic}>
                  {ic}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4 flex items-center gap-2">
            <button
              type="submit"
              disabled={savingCat}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-700 text-white text-sm font-semibold disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {editingCatId ? 'Update' : 'Add Category'}
            </button>
            {editingCatId && (
              <button
                type="button"
                onClick={() => {
                  setEditingCatId(null);
                  setCatName('');
                  setCatIcon('Tag');
                }}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-muted hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            )}
          </div>

          <div className="sm:col-span-12 flex items-center gap-2 flex-wrap pt-1">
            <span className="text-xs font-medium text-muted mr-1">Color:</span>
            {CATEGORY_COLOR_OPTIONS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCatColor(c)}
                className={`w-6 h-6 rounded-full transition-transform ${
                  catColor === c ? 'ring-2 ring-offset-2 ring-primary scale-110' : ''
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                >
                  <CategoryIcon name={cat.icon} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-navy dark:text-white truncate">
                    {cat.name}
                  </p>
                  <p className="text-[11px] text-muted dark:text-slate-400">
                    {cat.isDefault ? 'Predefined' : 'Custom'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(cat._id);
                    setCatName(cat.name);
                    setCatIcon(cat.icon || 'Tag');
                    setCatColor(cat.color || '#4F46E5');
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-primary"
                  title="Edit category"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                {cat.name !== 'Other' && (
                  <button
                    type="button"
                    onClick={() => setDeletingCat(cat)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-danger"
                    title="Delete category"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deletingCat)}
        title="Delete Category"
        message={`Delete category "${deletingCat?.name}"? Existing expenses with this category will retain their label.`}
        loading={deletingCatLoading}
        onCancel={() => setDeletingCat(null)}
        onConfirm={handleDeleteCatConfirm}
      />
    </div>
  );
};
