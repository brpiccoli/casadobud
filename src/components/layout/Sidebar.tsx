import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { ChartColumn, MessageCircle, PanelLeft, Plus, Search, Users, X } from 'lucide-react';
import { NavLink, useNavigate, useParams } from 'react-router';

import { BudWordmark } from '@/components/brand/BudWordmark';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ROUTES, rosterPath } from '@/constants/routes';
import { useVocabulary } from '@/contexts/VocabularyContext';
import { rosterTitle } from '@/features/roster/roster.utils';
import { useStaffConversationsQuery } from '@/hooks/useStaffConversationsQuery';
import { cn } from '@/lib/utils';

import { SidebarConversationList } from './SidebarConversationList';
import { SidebarUserMenu } from './SidebarUserMenu';
import { sidebarNavItemVariants, sidebarStyles as styles } from './Sidebar.styles';
import type { SidebarNavItem, SidebarProps } from './Sidebar.types';

const SEARCH_DEBOUNCE_MS = 250;

const BASE_NAV_ITEMS: SidebarNavItem[] = [
  { to: ROUTES.chat, label: 'Chat', icon: MessageCircle },
  { to: ROUTES.charts, label: 'Gráficos', icon: ChartColumn },
];

export function Sidebar({
  onCollapse,
  collapseLabel = 'Recolher barra lateral',
  onNavigate,
  className,
}: SidebarProps) {
  const navigate = useNavigate();
  const { conversationId } = useParams();
  const { trilha, t } = useVocabulary();
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const { data: conversations = [], isPending, isError, refetch } = useStaffConversationsQuery();

  useEffect(() => {
    const timer = window.setTimeout(() => setSearchQuery(searchInput), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const clearSearch = () => {
    setSearchInput('');
    setSearchQuery('');
  };

  const navItems = useMemo<SidebarNavItem[]>(
    () => [
      ...BASE_NAV_ITEMS,
      { to: rosterPath(trilha), label: rosterTitle(trilha, t), icon: Users },
    ],
    [trilha, t],
  );

  // TODO(Bruno): /graficos → layout padrão por trilha/papel (99:5 clube · 147:3 instituição · 4:7 gestão).
  const chartsPath = ROUTES.charts;

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    clearSearch();
  };

  const handleNewConversation = () => {
    clearSearch();
    navigate(ROUTES.chat);
    onNavigate?.();
  };

  return (
    <aside className={cn(styles.root, className)} aria-label="Navegação principal">
      <div className={styles.header}>
        <Button
          variant="quiet"
          size="icon-sm"
          className={styles.collapseButton}
          onClick={onCollapse}
          aria-label={collapseLabel}
        >
          <PanelLeft />
        </Button>
        <BudWordmark size="md" />
      </div>

      <div className={styles.searchWrap}>
        <Search className={styles.searchIcon} aria-hidden />
        <Input
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          onKeyDown={handleSearchKeyDown}
          placeholder="Buscar"
          aria-label="Buscar conversas"
          className={styles.searchInput}
        />
        {searchInput ? (
          <Button
            variant="quiet"
            size="icon-xs"
            className={styles.clearSearchButton}
            onClick={clearSearch}
            aria-label="Limpar busca"
          >
            <X className="size-3.75" />
          </Button>
        ) : null}
      </div>

      <Button variant="quiet" className={styles.newConversation} onClick={handleNewConversation}>
        <Plus />
        Nova conversa
      </Button>

      <nav className={styles.nav}>
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to === ROUTES.charts ? chartsPath : to}
            end={to !== ROUTES.chat && to !== ROUTES.charts}
            onClick={onNavigate}
            className={({ isActive }) => sidebarNavItemVariants({ active: isActive })}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>

      <ScrollArea className={styles.scrollArea}>
        <SidebarConversationList
          conversations={conversations}
          searchQuery={searchQuery}
          activeConversationId={conversationId}
          onNavigate={onNavigate}
          isLoading={isPending}
          isError={isError}
          onRetry={() => void refetch()}
        />
      </ScrollArea>

      <div className={styles.footer}>
        <SidebarUserMenu onNavigate={onNavigate} />
      </div>
    </aside>
  );
}
