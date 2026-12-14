import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Archive,
  Bookmark,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Database,
  Folder,
  FolderOpen,
  Globe,
  Hash,
  Inbox,
  Layers,
  Monitor,
  Moon,
  PanelLeftClose,
  Plus,
  Sun,
  Sunrise,
  Trash2,
  X,
} from 'lucide-react';
import type { AccentColor, Project, SmartListId } from '../types';
import { useAppStore } from '../store/useAppStore';
import { getTranslations } from '../i18n/translations';
import { formatDualDate, getTodayIso } from '../utils/calendar';
import { getSmartListCounts } from '../utils/taskFilters';
import { backdropVariants, EASE_OUT, SPRING_DRAWER, SPRING_SNAPPY } from '../utils/motion';

const SWATCH_COLORS = ['#10B981', '#0D9488', '#6D7FA3', '#8B5CF6', '#D97706', '#E15B64', '#6B7280'];

export function Sidebar() {
  const {
    tasks,
    projects,
    tags,
    savedFilters,
    filters,
    settings,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    selectSmartList,
    selectProject,
    toggleTagFilter,
    addProject,
    toggleProjectCollapse,
    deleteProject,
    addTag,
    deleteTag,
    applyFilterPreset,
    deleteFilterPreset,
    setLanguage,
    setTheme,
    setAccent,
    toggleSidebarCollapsed,
    setDataModalOpen,
  } = useAppStore();

  const t = getTranslations(settings.language);
  const todayIso = getTodayIso();
  const counts = useMemo(() => getSmartListCounts(tasks, todayIso), [tasks, todayIso]);

  const [addingProject, setAddingProject] = useState(false);
  const [projName, setProjName] = useState('');
  const [projParent, setProjParent] = useState<string>('');
  const [projColor, setProjColor] = useState(SWATCH_COLORS[0]);

  const [addingTag, setAddingTag] = useState(false);
  const [tagName, setTagName] = useState('');
  const [tagColor, setTagColor] = useState(SWATCH_COLORS[2]);

  const smartLists: Array<{ id: SmartListId; label: string; icon: React.ReactNode; warn?: boolean }> = [
    { id: 'all', label: t.allTasks, icon: <Layers className="w-4 h-4" /> },
    { id: 'inbox', label: t.inbox, icon: <Inbox className="w-4 h-4" /> },
    { id: 'today', label: t.today, icon: <Sun className="w-4 h-4" /> },
    { id: 'tomorrow', label: t.tomorrow, icon: <Sunrise className="w-4 h-4" /> },
    { id: 'upcoming', label: t.upcoming, icon: <CalendarDays className="w-4 h-4" /> },
    { id: 'overdue', label: t.overdue, icon: <AlertCircle className="w-4 h-4" />, warn: counts.overdue > 0 },
    { id: 'nodate', label: t.nodate, icon: <CalendarClock className="w-4 h-4" /> },
    { id: 'completed', label: t.completed, icon: <CheckCircle2 className="w-4 h-4" /> },
    { id: 'archived', label: t.archived, icon: <Archive className="w-4 h-4" /> },
  ];

  const accentOptions: Array<{ id: AccentColor; label: string; swatch: string }> = [
    { id: 'emerald', label: t.accentEmerald, swatch: '#10B981' },
    { id: 'amber', label: t.accentAmber, swatch: '#D97706' },
    { id: 'mono', label: t.accentMono, swatch: '#9CA3AF' },
  ];

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;
    addProject(projName, projColor, projParent || null);
    setProjName('');
    setProjParent('');
    setAddingProject(false);
  };

  const handleCreateTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagName.trim()) return;
    addTag(tagName, tagColor);
    setTagName('');
    setAddingTag(false);
  };

  const cycleTheme = () => {
    const order = ['dark', 'light', 'system'] as const;
    const next = order[(order.indexOf(settings.theme) + 1) % order.length];
    setTheme(next);
  };

  const singleTagFocus =
    filters.projectId === null && filters.smartList === 'all' && filters.tagIds.length === 1
      ? filters.tagIds[0]
      : null;

  const renderProjectTree = (parentId: string | null, depth = 0, isMobile = false) => {
    const children = projects.filter((p) => p.parentId === parentId);
    if (children.length === 0) return null;

    return children.map((project: Project) => {
      const subProjects = projects.filter((p) => p.parentId === project.id);
      const hasChildren = subProjects.length > 0;
      const isSelected = filters.projectId === project.id;
      const taskCount = tasks.filter(
        (tk) => !tk.archived && !tk.completed && tk.projectId === project.id
      ).length;
      const displayName =
        settings.language === 'fa' && project.nameFa ? project.nameFa : project.name;

      return (
        <div key={project.id}>
          <div
            className={`relative group flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-[13px] transition-colors duration-150 ${
              isSelected
                ? 'text-[var(--text-primary)] font-medium'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]'
            }`}
            style={{ paddingInlineStart: `${8 + depth * 15}px` }}
          >
            {isSelected && (
              <motion.span
                layoutId={isMobile ? 'activeSidebarItemMobile' : 'activeSidebarItem'}
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-lg bg-[var(--bg-surface-hover)] pointer-events-none"
              />
            )}
            <div className="relative z-10 flex items-center gap-1.5 min-w-0 flex-1">
              {hasChildren ? (
                <button
                  type="button"
                  onClick={() => toggleProjectCollapse(project.id)}
                  aria-label={`Toggle ${displayName}`}
                  className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer active:scale-90 transition-transform"
                >
                  <ChevronRight
                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                      project.collapsed ? 'rtl:rotate-180' : 'rotate-90'
                    }`}
                  />
                </button>
              ) : (
                <span className="w-3.5 shrink-0" />
              )}
              <button
                type="button"
                onClick={() => selectProject(project.id)}
                className="flex items-center gap-2 min-w-0 flex-1 text-start cursor-pointer"
              >
                {isSelected ? (
                  <FolderOpen className="w-3.5 h-3.5 shrink-0 opacity-85" style={{ color: project.color }} />
                ) : (
                  <Folder className="w-3.5 h-3.5 shrink-0 opacity-75" style={{ color: project.color }} />
                )}
                <span className="truncate">{displayName}</span>
              </button>
            </div>
            <div className="relative z-10 flex items-center gap-1 shrink-0">
              {taskCount > 0 && (
                <span className="text-[11px] font-mono-num text-[var(--text-muted)]">
                  {taskCount}
                </span>
              )}
              <button
                type="button"
                onClick={() => deleteProject(project.id)}
                aria-label={`Delete project ${displayName}`}
                className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 text-[var(--text-muted)] hover:text-[#E15B64] transition-opacity duration-150 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
          <AnimatePresence initial={false}>
            {hasChildren && !project.collapsed && (
              <motion.div
                key={`children-${project.id}`}
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.18, ease: EASE_OUT }}
                className="overflow-hidden"
              >
                {renderProjectTree(project.id, depth + 1, isMobile)}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    });
  };

  const renderSidebarContent = (isMobile: boolean) => (
    <aside
      aria-label="Workspace navigation"
      className="flex flex-col h-full w-[252px] shrink-0 bg-[var(--bg-sidebar)] border-e border-[var(--border-hairline)] select-none transition-colors duration-200"
    >
      {/* Brand + Simultaneous Dual Today Header + Collapse Toggle */}
      <div className="px-4 py-3.5 border-b border-[var(--border-hairline)]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0 bg-[#0C0D0F] ring-1 ring-[var(--border-hairline)] flex items-center justify-center">
              <img
                src="/assets/aistudio/Gemini_Generated_Image_erz7swerz7swerz7_5fa1297e.jpeg"
                alt={t.appName}
                width={28}
                height={28}
                className="w-full h-full object-cover scale-[1.78] select-none pointer-events-none"
              />
            </div>
            <span className="font-display font-semibold text-[15px] tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              {t.appName}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label={t.collapseSidebar}
              title={t.collapseSidebar}
              className="hidden lg:flex p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors"
            >
              <PanelLeftClose className="w-4 h-4 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label={t.close}
              className="lg:hidden p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div
          className="mt-2 text-[11px] font-mono-num text-[var(--text-muted)] truncate"
          dir="ltr"
          title={formatDualDate(todayIso, { style: 'long', lang: settings.language })}
        >
          {formatDualDate(todayIso, {
            style: 'compact',
            lang: settings.language,
          })}
        </div>
      </div>

      {/* Scrollable Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-3.5 space-y-6">
        {/* Smart Lists */}
        <div>
          <h2 className="px-2.5 mb-2 text-[11px] font-medium text-[var(--text-muted)]">
            {t.smartLists}
          </h2>
          <div className="space-y-0.5">
            {smartLists.map((item) => {
              const active =
                filters.smartList === item.id &&
                filters.projectId === null &&
                !(item.id === 'all' && singleTagFocus !== null);
              const count = counts[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectSmartList(item.id)}
                  className={`relative w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors duration-150 cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] ${
                    active
                      ? 'text-[var(--text-primary)] font-medium'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId={isMobile ? 'activeSidebarItemMobile' : 'activeSidebarItem'}
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-lg bg-[var(--bg-surface-hover)] pointer-events-none"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                    <span
                      className={
                        item.warn
                          ? 'text-[#E15B64] dark:text-[#F87171]/85'
                          : active
                            ? 'text-[var(--accent-text)]'
                            : 'text-[var(--text-muted)]'
                      }
                    >
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {count > 0 && (
                    <span
                      className={`relative z-10 text-[11px] font-mono-num shrink-0 ${
                        item.warn
                          ? 'text-[#E15B64] dark:text-[#F87171]/85 font-medium'
                          : active
                            ? 'text-[var(--text-secondary)]'
                            : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Nested Projects / Folders */}
        <div>
          <div className="flex items-center justify-between px-2.5 mb-2">
            <h2 className="text-[11px] font-medium text-[var(--text-muted)]">
              {t.projects}
            </h2>
            <button
              type="button"
              onClick={() => setAddingProject((v) => !v)}
              aria-label={t.newProject}
              className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {addingProject && (
            <form
              onSubmit={handleCreateProject}
              className="mb-2.5 p-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2"
            >
              <input
                type="text"
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                placeholder={t.newProject}
                autoFocus
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
              />
              <select
                value={projParent}
                onChange={(e) => setProjParent(e.target.value)}
                aria-label={t.parentProject}
                className="w-full px-2 py-1.5 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-secondary)] focus:outline-none"
              >
                <option value="">{t.noneRoot}</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {settings.language === 'fa' && p.nameFa ? p.nameFa : p.name}
                  </option>
                ))}
              </select>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {SWATCH_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setProjColor(c)}
                      aria-label={`Select color ${c}`}
                      className={`w-3.5 h-3.5 rounded-full transition-transform ${
                        projColor === c ? 'scale-110 ring-2 ring-offset-1 ring-[var(--accent)] ring-offset-[var(--bg-surface)]' : 'opacity-75 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  className="px-2.5 py-1 text-xs font-medium rounded-md transition-colors"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                >
                  {t.add}
                </button>
              </div>
            </form>
          )}

          <div className="space-y-0.5">{renderProjectTree(null, 0, isMobile)}</div>
        </div>

        {/* Custom Tags / Labels */}
        <div>
          <div className="flex items-center justify-between px-2.5 mb-2">
            <h2 className="text-[11px] font-medium text-[var(--text-muted)]">
              {t.tags}
            </h2>
            <button
              type="button"
              onClick={() => setAddingTag((v) => !v)}
              aria-label={t.newTag}
              className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] active:scale-90 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <AnimatePresence initial={false}>
            {addingTag && (
              <motion.form
                key="add-tag-form"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.16, ease: EASE_OUT }}
                onSubmit={handleCreateTag}
                className="overflow-hidden mb-2.5"
              >
                <div className="p-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2">
                  <input
                    type="text"
                    value={tagName}
                    onChange={(e) => setTagName(e.target.value)}
                    placeholder={t.newTag}
                    autoFocus
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {SWATCH_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setTagColor(c)}
                          aria-label={`Tag color ${c}`}
                          className={`w-3.5 h-3.5 rounded-full transition-transform cursor-pointer active:scale-90 ${
                            tagColor === c ? 'scale-110 ring-2 ring-offset-1 ring-[var(--accent)] ring-offset-[var(--bg-surface)]' : 'opacity-75 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <button
                      type="submit"
                      className="px-2.5 py-1 text-xs font-medium rounded-md active:scale-[0.97] transition-all cursor-pointer"
                      style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                    >
                      {t.add}
                    </button>
                  </div>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          <div className="space-y-0.5">
            {tags.map((tag) => {
              const active = filters.tagIds.includes(tag.id);
              const isPrimaryHighlight = singleTagFocus === tag.id;
              const label = settings.language === 'fa' && tag.nameFa ? tag.nameFa : tag.name;
              return (
                <div
                  key={tag.id}
                  className={`relative group flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] transition-colors duration-150 ${
                    active
                      ? isPrimaryHighlight
                        ? 'text-[var(--text-primary)] font-medium'
                        : 'bg-[var(--bg-surface-hover)] text-[var(--text-primary)] font-medium'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isPrimaryHighlight && (
                    <motion.span
                      layoutId={isMobile ? 'activeSidebarItemMobile' : 'activeSidebarItem'}
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-lg bg-[var(--bg-surface-hover)] pointer-events-none"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => toggleTagFilter(tag.id)}
                    className="relative z-10 flex items-center gap-2 min-w-0 flex-1 text-start cursor-pointer"
                  >
                    <Hash className="w-3.5 h-3.5 shrink-0 opacity-75" style={{ color: tag.color }} />
                    <span className="truncate">{label}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTag(tag.id)}
                    aria-label={`Delete tag ${label}`}
                    className="relative z-10 opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 text-[var(--text-muted)] hover:text-[#E15B64] transition-opacity duration-150 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Saved Filter Presets */}
        {savedFilters.length > 0 && (
          <div>
            <h2 className="px-2.5 mb-2 text-[11px] font-medium text-[var(--text-muted)]">
              {t.savedFilters}
            </h2>
            <div className="space-y-0.5">
              {savedFilters.map((preset) => {
                const label =
                  settings.language === 'fa' && preset.nameFa ? preset.nameFa : preset.name;
                return (
                  <div
                    key={preset.id}
                    className="group flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => applyFilterPreset(preset.id)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-start"
                    >
                      <Bookmark className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0 opacity-80" />
                      <span className="truncate">{label}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteFilterPreset(preset.id)}
                      aria-label={`Delete preset ${label}`}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 text-[var(--text-muted)] hover:text-[#E15B64] transition-opacity"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Bottom Utility Controls: Accent Switcher, Language (EN/FA RTL), Theme (Dark/Light/System), Backup */}
      <div className="p-3 border-t border-[var(--border-hairline)] space-y-2">
        {/* Minimal Accent Color Switcher */}
        <div className="flex items-center justify-between px-1.5">
          <span className="text-[11px] text-[var(--text-muted)]">{t.accentColor}</span>
          <div className="flex items-center gap-1.5" role="group" aria-label={t.accentColor}>
            {accentOptions.map((opt) => {
              const selected = settings.accent === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAccent(opt.id)}
                  aria-label={opt.label}
                  aria-pressed={selected}
                  title={opt.label}
                  className={`w-4 h-4 rounded-full transition-all duration-150 active:scale-90 cursor-pointer ${
                    selected
                      ? 'scale-110 ring-2 ring-offset-2 ring-[var(--text-primary)] ring-offset-[var(--bg-sidebar)]'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: opt.swatch }}
                />
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setLanguage(settings.language === 'en' ? 'fa' : 'en')}
            aria-label="Toggle language and RTL direction"
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] active:scale-[0.97] transition-all duration-150 whitespace-nowrap cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            <span>{t.languageToggle}</span>
          </button>

          <button
            type="button"
            onClick={cycleTheme}
            aria-label="Switch color theme"
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] active:scale-[0.97] transition-all duration-150 whitespace-nowrap cursor-pointer"
          >
            {settings.theme === 'light' ? (
              <Sun className="w-3.5 h-3.5 text-[#D99B38]" />
            ) : settings.theme === 'dark' ? (
              <Moon className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
            ) : (
              <Monitor className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            )}
            <span>
              {settings.theme === 'light'
                ? t.themeLight
                : settings.theme === 'dark'
                  ? t.themeDark
                  : t.themeSystem}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setDataModalOpen(true)}
          className="w-full flex items-center justify-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] active:scale-[0.98] transition-all duration-150 cursor-pointer"
        >
          <Database className="w-3.5 h-3.5" />
          <span>{t.exportImport}</span>
        </button>
      </div>
    </aside>
  );

  const isRtl = settings.language === 'fa';

  return (
    <>
      {/* Desktop collapsible sidebar with fluid width + opacity animation */}
      <AnimatePresence initial={false}>
        {!settings.sidebarCollapsed && (
          <motion.div
            key="desktop-sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 252, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE_OUT }}
            className="hidden lg:block h-full overflow-hidden shrink-0"
          >
            {renderSidebarContent(false)}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <motion.div
              key="mobile-backdrop"
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <motion.div
              key="mobile-drawer"
              initial={{ x: isRtl ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: isRtl ? '100%' : '-100%' }}
              transition={SPRING_DRAWER}
              className="relative z-10 h-full"
            >
              {renderSidebarContent(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
