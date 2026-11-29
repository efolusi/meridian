// Meridian docs demos — navigation.

// @demo Sidebar Application shell
export function SidebarDemo() {
  const { SidebarProvider, Sidebar, SidebarHeader, SidebarInput, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarMenuBadge, SidebarFooter, SidebarRail, SidebarInset, SidebarTrigger, Avatar, AvatarFallback, Icon } = window.EfolusiDesignSystem_4ffc3d;
  return <div style={{ width: '100%', maxWidth: 760, height: 420, overflow: 'hidden', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)' }}>
    <SidebarProvider style={{ '--sidebar-width': '220px', minHeight: 420 }}>
      <Sidebar collapsible="icon">
        <SidebarHeader><strong className="ef-sidebar__collapse-hide">Northstar</strong><SidebarInput placeholder="Search workspace…" aria-label="Search workspace" /></SidebarHeader>
        <SidebarContent><SidebarGroup><SidebarGroupLabel>Operations</SidebarGroupLabel><SidebarGroupContent><SidebarMenu>
          {[['layout-dashboard', 'Overview'], ['activity', 'Live runs'], ['inbox', 'Inbox'], ['settings', 'Settings']].map(([icon, label], index) => <SidebarMenuItem key={label}><SidebarMenuButton href={`#sidebar-${label.toLowerCase().replace(' ', '-')}`} isActive={index === 0}><span className="ef-sidebar-menu-button__icon"><Icon name={icon} size={16} /></span><span>{label}</span>{label === 'Inbox' ? <SidebarMenuBadge>3</SidebarMenuBadge> : null}</SidebarMenuButton></SidebarMenuItem>)}
        </SidebarMenu></SidebarGroupContent></SidebarGroup></SidebarContent>
        <SidebarFooter><SidebarMenu><SidebarMenuItem><SidebarMenuButton><Avatar size="sm"><AvatarFallback>AO</AvatarFallback></Avatar><span>Ada Obi</span></SidebarMenuButton></SidebarMenuItem></SidebarMenu></SidebarFooter><SidebarRail />
      </Sidebar>
      <SidebarInset><header style={{ height: 52, display: 'flex', alignItems: 'center', gap: 8, paddingInline: 14, borderBottom: '1px solid var(--border-default)' }}><SidebarTrigger /><strong>Operations</strong></header><div style={{ padding: 20 }}><h3 style={{ margin: 0 }}>Release health</h3><p style={{ color: 'var(--text-secondary)' }}>All customer-facing regions are healthy.</p></div></SidebarInset>
    </SidebarProvider>
  </div>;
}

// @demo Sidebar Floating panel
export function SidebarFloatingDemo() {
  const { SidebarProvider, Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarMenuBadge, SidebarInset, Icon } = window.EfolusiDesignSystem_4ffc3d;
  return <div style={{ width: '100%', maxWidth: 760, height: 320, overflow: 'hidden', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)' }}>
    <SidebarProvider style={{ '--sidebar-width': '220px', minHeight: 320 }}>
      <Sidebar variant="floating" collapsible="none">
        <SidebarContent><SidebarGroup><SidebarGroupLabel>Operations</SidebarGroupLabel><SidebarGroupContent><SidebarMenu>
          {[['layout-dashboard', 'Overview', null], ['activity', 'Live runs', '12'], ['inbox', 'Inbox', '3']].map(([icon, label, count], index) => <SidebarMenuItem key={label}><SidebarMenuButton href="#sidebar-floating" isActive={index === 0}><Icon name={icon} /><span>{label}</span></SidebarMenuButton>{count ? <SidebarMenuBadge>{count}</SidebarMenuBadge> : null}</SidebarMenuItem>)}
        </SidebarMenu></SidebarGroupContent></SidebarGroup></SidebarContent>
      </Sidebar>
      <SidebarInset><div style={{ padding: 16 }}><strong>Operations</strong></div></SidebarInset>
    </SidebarProvider>
  </div>;
}

// @demo AccountCard Signed-in person
export function AccountCardDemo() {
  const { AccountCard } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <div style={{ display: 'grid', gap: 'var(--space-3)', width: 240 }}>
      <AccountCard name="Ada Obi" email="ada@example.com" />
      <AccountCard email="grace@example.com" />
      <div style={{ width: 72 }}><AccountCard name="Ada Obi" email="ada@example.com" compact /></div>
    </div>
  );
}

// @demo Breadcrumb Path trail
export function BreadcrumbsDemo() {
  const { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, BreadcrumbSeparator, BreadcrumbEllipsis } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem><BreadcrumbLink href="#">Workspace</BreadcrumbLink></BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem><BreadcrumbEllipsis /></BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem><BreadcrumbPage>Flight rebooking</BreadcrumbPage></BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

// @demo Menubar Application menus
export function MenubarDemo() {
  const { Menubar, MenubarMenu, MenubarTrigger, MenubarContent, MenubarItem, MenubarCheckboxItem, MenubarRadioGroup, MenubarRadioItem, MenubarSeparator, MenubarShortcut, MenubarSub, MenubarSubTrigger, MenubarSubContent } = window.EfolusiDesignSystem_4ffc3d;
  const [statusBar, setStatusBar] = React.useState(true);
  const [zoom, setZoom] = React.useState('100');
  return <Menubar>
    <MenubarMenu><MenubarTrigger>File</MenubarTrigger><MenubarContent>
      <MenubarItem>New incident <MenubarShortcut>⌘N</MenubarShortcut></MenubarItem>
      <MenubarItem>Open runbook… <MenubarShortcut>⌘O</MenubarShortcut></MenubarItem>
      <MenubarSeparator />
      <MenubarSub><MenubarSubTrigger>Share</MenubarSubTrigger><MenubarSubContent><MenubarItem>Copy link</MenubarItem><MenubarItem>Invite responder</MenubarItem></MenubarSubContent></MenubarSub>
    </MenubarContent></MenubarMenu>
    <MenubarMenu><MenubarTrigger>View</MenubarTrigger><MenubarContent>
      <MenubarCheckboxItem checked={statusBar} onCheckedChange={setStatusBar}>Status bar</MenubarCheckboxItem>
      <MenubarSeparator />
      <MenubarRadioGroup value={zoom} onValueChange={setZoom}><MenubarRadioItem value="90">90%</MenubarRadioItem><MenubarRadioItem value="100">100%</MenubarRadioItem><MenubarRadioItem value="110">110%</MenubarRadioItem></MenubarRadioGroup>
    </MenubarContent></MenubarMenu>
  </Menubar>;
}

// @demo NavigationMenu Product discovery
export function NavigationMenuDemo() {
  const { NavigationMenu, NavigationMenuList, NavigationMenuItem, NavigationMenuTrigger, NavigationMenuContent, NavigationMenuLink, NavigationMenuIndicator } = window.EfolusiDesignSystem_4ffc3d;
  const linkStyle = { width: 220 };
  return <div style={{ minHeight: 210, display: 'flex', alignItems: 'flex-start', justifyContent: 'center' }}>
    <NavigationMenu>
      <NavigationMenuList>
        <NavigationMenuItem value="platform">
          <NavigationMenuTrigger>Platform</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuLink href="#automation" style={linkStyle}><strong>Automation</strong><span style={{ color: 'var(--text-secondary)' }}>Build dependable operational workflows.</span></NavigationMenuLink>
            <NavigationMenuLink href="#observability" style={linkStyle}><strong>Observability</strong><span style={{ color: 'var(--text-secondary)' }}>Trace every run and investigate failures.</span></NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem value="resources">
          <NavigationMenuTrigger>Resources</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuLink href="#guides" style={linkStyle}><strong>Guides</strong><span style={{ color: 'var(--text-secondary)' }}>Patterns for shipping production workflows.</span></NavigationMenuLink>
            <NavigationMenuLink href="#changelog" style={linkStyle}><strong>Changelog</strong><span style={{ color: 'var(--text-secondary)' }}>Follow improvements across the platform.</span></NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem><NavigationMenuLink href="#pricing">Pricing</NavigationMenuLink></NavigationMenuItem>
        <NavigationMenuIndicator />
      </NavigationMenuList>
    </NavigationMenu>
  </div>;
}

// @demo PageControl Dots pager
export function PageControlDemo() {
  const { PageControl } = window.EfolusiDesignSystem_4ffc3d;
  const [i, setI] = React.useState(1);
  return <PageControl count={5} index={i} onChange={setI} label="Onboarding step" />;
}

// @demo Pagination Numbered pages
export function PaginationDemo() {
  const { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationLink, PaginationEllipsis, PaginationNext } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem><PaginationPrevious href="#runs-page-1" /></PaginationItem>
        <PaginationItem><PaginationLink href="#runs-page-1">1</PaginationLink></PaginationItem>
        <PaginationItem><PaginationLink href="#runs-page-2" isActive>2</PaginationLink></PaginationItem>
        <PaginationItem><PaginationLink href="#runs-page-3">3</PaginationLink></PaginationItem>
        <PaginationItem><PaginationEllipsis /></PaginationItem>
        <PaginationItem><PaginationNext href="#runs-page-3" /></PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

// @demo SegmentedControl Exclusive views
export function SegmentedControlDemo() {
  const { SegmentedControl } = window.EfolusiDesignSystem_4ffc3d;
  const [v, setV] = React.useState('board');
  return <SegmentedControl value={v} onChange={setV} options={[
    { id: 'list', label: 'List', icon: 'menu' },
    { id: 'board', label: 'Board', icon: 'layout-dashboard' },
    { id: 'timeline', label: 'Timeline', icon: 'chart-line' },
  ]} />;
}

// @demo SideNav Grouped app navigation
export function SideNavDemo() {
  const { SideNav } = window.EfolusiDesignSystem_4ffc3d;
  const [v, setV] = React.useState('runs');
  return (
    <div style={{ display: 'flex', width: 'fit-content', height: 480, border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
      <SideNav storageKey={null} brand="Meridian" value={v} onChange={setV} account={{ name: 'Ada Obi', email: 'ada@example.com' }} menuItems={[{ id: 'account', label: 'Account settings', icon: 'settings', onSelect: () => setV('settings') }]} onSignOut={() => setV('home')} groups={[
        { items: [
          { id: 'home', label: 'Overview', icon: 'house' },
          { id: 'runs', label: 'Runs', icon: 'bot', badge: 3 },
          { id: 'data', label: 'Data', icon: 'database' },
        ] },
        { label: 'Workspace', items: [
          { id: 'members', label: 'Members', icon: 'users' },
          { id: 'settings', label: 'Settings', icon: 'settings' },
        ] },
      ]} />
    </div>
  );
}

// @demo SideNav Account menu with Theme, Language and links
export function SideNavAccountMenuDemo() {
  const { SideNav } = window.EfolusiDesignSystem_4ffc3d;
  const [v, setV] = React.useState('settings');
  const [lang, setLang] = React.useState('en');
  const id = lang === 'id';
  return (
    <div style={{ display: 'flex', width: 'fit-content', height: 480, border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
      <SideNav storageKey={null} brand="Meridian" lang={lang} value={v} onChange={setV} onSignOut={() => setV('home')}
        account={{ name: 'Ada Obi', email: 'ada@example.com', items: [
          { kind: 'text', label: 'ada@example.com' },
          { kind: 'theme' },
          { kind: 'choice', id: 'language', label: id ? 'Bahasa' : 'Language', icon: 'globe', value: lang, onChange: setLang, options: [{ value: 'id', label: 'Indonesia', lang: 'id' }, { value: 'en', label: 'English', lang: 'en' }] },
          { kind: 'divider' },
          { kind: 'link', id: 'help', label: id ? 'Bantuan' : 'Help', icon: 'life-buoy', href: 'https://meridian.example/help' },
          { kind: 'link', id: 'terms', label: id ? 'Ketentuan platform' : 'Platform terms', icon: 'file-text', href: 'https://meridian.example/terms', external: true },
          { kind: 'link', id: 'privacy', label: id ? 'Pemberitahuan privasi' : 'Privacy notice', icon: 'shield-check', href: 'https://meridian.example/privacy', external: true },
          { kind: 'divider' },
        ] }}
        menuItems={[{ id: 'admin', label: id ? 'Konsol admin' : 'Admin console', icon: 'layout-dashboard', onSelect: () => setV('settings') }]}
        groups={[
          { items: [
            { id: 'home', label: id ? 'Ringkasan' : 'Overview', icon: 'house' },
            { id: 'settings', label: id ? 'Pengaturan' : 'Settings', icon: 'settings' },
          ] },
        ]} />
    </div>
  );
}

// @demo SideNav Collapsed rail
export function SideNavCollapsedDemo() {
  const { SideNav } = window.EfolusiDesignSystem_4ffc3d;
  const [v, setV] = React.useState('runs');
  return (
    <div style={{ display: 'flex', width: 'fit-content', height: 480, border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
      <SideNav defaultCollapsed storageKey={null} brand="Meridian" value={v} onChange={setV} account={{ name: 'Ada Obi', email: 'ada@example.com' }} menuItems={[{ id: 'account', label: 'Account settings', icon: 'settings', onSelect: () => setV('settings') }]} onSignOut={() => setV('home')} groups={[
        { items: [
          { id: 'home', label: 'Overview', icon: 'house' },
          { id: 'runs', label: 'Runs', icon: 'bot', badge: 3 },
          { id: 'data', label: 'Data', icon: 'database' },
        ] },
        { label: 'Workspace', items: [
          { id: 'members', label: 'Members', icon: 'users' },
          { id: 'settings', label: 'Settings', icon: 'settings' },
        ] },
      ]} />
    </div>
  );
}

// @demo Steps Progress checklist
export function StepsDemo() {
  const { Steps } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <div style={{ width: 340 }}>
      <Steps current={1} items={[
        { title: 'Connect your data', description: 'Read-only warehouse credentials.' },
        { title: 'Pick an agent', description: 'Start from a template or blank.' },
        { title: 'First run', description: 'Review the plan before it executes.' },
      ]} />
    </div>
  );
}

// @demo Steps Horizontal
export function StepsHorizontal() {
  const { Steps } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <div style={{ width: '100%', maxWidth: 560 }}>
      <Steps orientation="horizontal" current={2} items={[
        { title: 'Account' }, { title: 'Workspace' }, { title: 'Invite team' }, { title: 'Done' },
      ]} />
    </div>
  );
}

// @demo Tabs With counts
export function TabsDemo() {
  const { Tabs, TabsList, TabsTrigger, TabsContent } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <div style={{ width: '100%', maxWidth: 480 }}>
      <Tabs defaultValue="active">
        <TabsList variant="line"><TabsTrigger value="active">Active · 12</TabsTrigger><TabsTrigger value="scheduled">Scheduled · 4</TabsTrigger><TabsTrigger value="archived">Archived</TabsTrigger></TabsList>
        <TabsContent value="active">Showing production runs that are active now.</TabsContent>
        <TabsContent value="scheduled">Showing runs waiting for their next window.</TabsContent>
        <TabsContent value="archived">Showing retained run history.</TabsContent>
      </Tabs>
    </div>
  );
}

// @demo TopNav Page header bar
export function TopNavDemo() {
  const {
    TopNav,
    Breadcrumb,
    BreadcrumbList,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbPage,
    BreadcrumbSeparator,
    Button,
    IconButton,
    Avatar,
    AvatarFallback,
  } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <div style={{ width: '100%', maxWidth: 640, border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
      <TopNav floating sticky leading={(
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbLink href="#agents">Agents</BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>Flight rebooking</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      )}>
        <IconButton variant="quiet" icon="bell" label="Notifications" />
        <Button size="sm" iconLeft="play">Run now</Button>
        <Avatar><AvatarFallback>AO</AvatarFallback></Avatar>
      </TopNav>
      <div style={{ height: 64, background: 'var(--surface-page)' }}></div>
    </div>
  );
}

// @demo SkipLink Skip to content
export function SkipLinkDemo() {
  const { SkipLink } = window.EfolusiDesignSystem_4ffc3d;
  // Focus the link to reveal it: it is off-screen until it has focus, which is
  // the whole point — it must be reachable by Tab without taking up space.
  return (
    <div style={{ position: 'relative', minHeight: 96, padding: 'var(--space-4)' }}>
      <SkipLink href="#skiplink-demo-target" />
      <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
        Press Tab with this panel focused: the link appears at the top-left.
      </p>
      <p id="skiplink-demo-target" tabIndex={-1} style={{ marginBlockStart: 'var(--space-4)', fontSize: 'var(--text-sm)' }}>
        The target carries tabIndex=-1 so focus actually lands here.
      </p>
    </div>
  );
}

// @demo TabBar Phone tab bar
export function TabBarDemo() {
  const { TabBar } = window.EfolusiDesignSystem_4ffc3d;
  const [value, setValue] = React.useState('docs');
  const items = [
    { id: 'home', label: 'Products', href: '#products', icon: 'package' },
    { id: 'docs', label: 'Docs', href: '#docs', icon: 'book-open' },
    { id: 'settings', label: 'Settings', href: '#settings', icon: 'settings' },
  ];
  // On a phone the bar is fixed to the bottom and hidden from 720px up; the demo shows it in place.
  return (
    <div onClick={(e) => { const a = e.target.closest('a'); if (a) { e.preventDefault(); setValue(items.find((i) => a.getAttribute('href') === i.href).id); } }} style={{ width: '100%', maxWidth: 420 }}>
      <TabBar aria-label="Screens" value={value} items={items} style={{ position: 'static', display: 'flex', width: '100%' }} />
    </div>
  );
}
