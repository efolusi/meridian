// Meridian docs demos — marketing.

// @demo Section Section with a heading
export function SectionDemo() {
  const { Section, SectionHead, Button } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <Section ruled style={{ paddingBlock: 'var(--space-12)' }}>
      <SectionHead
        eyebrow="Products"
        title="Tools that run on your own machine"
        lede="Open source, self-hosted and private by default."
        align="center"
      >
        <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-3)' }}>
          <Button shape="pill" size="xl" iconRight="arrow-right">Start free</Button>
          <Button shape="pill" size="lg" variant="secondary">Read the docs</Button>
        </div>
      </SectionHead>
    </Section>
  );
}

// @demo Section Band tone
export function SectionBand() {
  const { Section, SectionHead } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <Section tone="band" style={{ paddingBlock: 'var(--space-12)' }}>
      <SectionHead eyebrow="Made in Indonesia" title="Built in Indonesia, used everywhere." lede="Every label comes from your own dictionary, in Indonesian and English." />
    </Section>
  );
}

// @demo Section Strong band for a hero
export function SectionBandStrong() {
  const { Section, SectionHead, Button } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <Section tone="band-strong" style={{ paddingBlock: 'var(--space-12)' }}>
      <SectionHead title="Your agent drafts, you say yes." lede="Warm in light and in dark. The buttons keep their edge on it." />
      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', marginTop: 'var(--space-6)' }}>
        <Button shape="pill" size="lg" iconBubble="arrow-down-right">Install</Button>
        <Button shape="pill" size="lg" variant="secondary" iconLeft="github">Read the source</Button>
      </div>
    </Section>
  );
}

// @demo Section Dark band for apps and plans
export function SectionBandDark() {
  const { Section, SectionHead, Button, FeatureGrid, FeatureCard, Badge } = window.EfolusiDesignSystem_4ffc3d;
  const apps = [
    ['laptop', 'On your Mac', 'Your inventory and terminal tabs, on your own device.'],
    ['smartphone', 'Approve from your phone', 'The command shows on your phone, and you allow it once.'],
    ['users', 'Teams', 'Shared targets and approvals with the people you work with.'],
  ];
  return (
    <Section tone="band-dark" style={{ paddingBlock: 'var(--space-12)' }}>
      <SectionHead title="The same rules on every screen" lede="The command line is ready today. The apps build on it." />
      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', margin: 'var(--space-6) 0 var(--space-8)' }}>
        <Button size="lg" iconLeft="github">Watch releases</Button>
        <Button size="lg" variant="secondary">Read the plan</Button>
      </div>
      <FeatureGrid>
        {apps.map(([icon, title, body]) => (
          <FeatureCard key={title} icon={icon} title={title} body={body} badge={<Badge variant="soon" />} />
        ))}
      </FeatureGrid>
    </Section>
  );
}

// @demo Thread The agent asks first
export function ThreadDemo() {
  const { Thread, ThreadMessage, Bubble, BubbleContent, Confirmation, ToolCall, PostCard } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <div style={{ width: '100%', maxWidth: 560 }}>
      <Thread label="An agent asks first">
        <ThreadMessage from="person" author="You">
          <Bubble align="end"><BubbleContent>Post the release note to both networks tonight at 19:00.</BubbleContent></Bubble>
        </ThreadMessage>
        <ThreadMessage author="Your agent">
          <Bubble variant="secondary"><BubbleContent>Here is the draft. One network is protected, so it needs your yes.</BubbleContent></Bubble>
          <PostCard label={<code>launch</code>} meta="Example post" text="Version 0.2 is out. Schedule posts from your terminal." />
        </ThreadMessage>
        <ThreadMessage>
          <Confirmation title="Schedule launch at 19:00?" description="Protected destination" defaultStatus="approved" approvedNote="Approved by you" />
        </ThreadMessage>
        <ThreadMessage>
          <ToolCall name="post schedule" summary='launch --to mastodon,bluesky --at "2026-12-19 19:00" --yes' status="success" icon="terminal" result="Scheduled for 19:00." />
        </ThreadMessage>
      </Thread>
    </div>
  );
}

// @demo PostCard Compact cards and facts
export function PostCardCompact() {
  const { PostCard } = window.EfolusiDesignSystem_4ffc3d;
  const thumb = <div style={{ aspectRatio: '4 / 3' }} />;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 12rem), 1fr))', gap: 'var(--space-3)', width: '100%' }}>
      <PostCard size="compact" tone="cocoa" icon="message-square" label="Mastodon" text="Version 0.2 is out. Schedule posts from your terminal." media={thumb} mediaAlt="The product mark" footer="Image with alt text" />
      <PostCard size="compact" tone="copper" icon="send" label="Telegram" text="Version 0.2 is out. Schedule posts from your terminal." footer="Image listed as a file path" />
      <PostCard size="compact" variant="file" tone="olive" icon="folder" label="Folder" fileName="20261219T114828Z_launch.md" footer="One Markdown file" />
      <PostCard tone="sand" icon="at-sign" label="Bluesky" meta="@you" text="Version 0.2 is out." footer="Image with alt text" facts={[{ label: 'Needs', value: 'An app password' }, { label: 'Images', value: 'Up to 4, with alt text' }]} />
    </div>
  );
}

// @demo PostCard A post and a file
export function PostCardDemo() {
  const { PostCard } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 15rem), 1fr))', gap: 'var(--space-3)', width: '100%' }}>
      <PostCard tone="cocoa" icon="message-square" label="Mastodon" meta="@you" text="Version 0.2 is out." media={<div style={{ aspectRatio: '16 / 7' }} />} mediaAlt="The product mark on sand" />
      <PostCard tone="sand" icon="at-sign" label="Bluesky" meta="@you" text="Version 0.2 is out." media={<div style={{ aspectRatio: '16 / 7' }} />} mediaAlt="The product mark on sand" altChip={false} />
      <PostCard variant="file" tone="olive" icon="folder" fileName="20261219T114828Z_launch.md" text={'---\npost: launch\n---\nVersion 0.2 is out.'} footer="One Markdown file" />
    </div>
  );
}

// @demo Button Pill shape
export function ButtonPill() {
  const { Button } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}>
      <Button shape="pill" size="sm">Get in touch</Button>
      <Button shape="pill">Sign in</Button>
      <Button shape="pill" size="xl" iconRight="arrow-right">Start free</Button>
      <Button shape="pill" variant="brand">Join the waitlist</Button>
    </div>
  );
}

// @demo Hero Centred hero with an accent word
export function HeroDemo() {
  const { Hero, HeroAccent, Button, StatusDot } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <Hero
      style={{ paddingBlock: 'var(--space-12)' }}
      title={<>Tools that run on <HeroAccent>your own</HeroAccent> machine</>}
      sub="Open source, self-hosted and private by default. Every word comes from your own dictionary."
      actions={<><Button shape="pill" size="xl" iconRight="arrow-right">Start free</Button><Button shape="pill" size="xl" variant="secondary">Read the docs</Button></>}
      proof={<><StatusDot status="success" /><span>All services running</span></>}
    />
  );
}

// @demo Hero A picture beside the title
export function HeroVisual() {
  const { Hero, Button, Thread, ThreadMessage, Bubble, BubbleContent, Confirmation } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <Hero
      align="start"
      style={{ paddingBlock: 'var(--space-12)' }}
      title="Post from your own computer."
      sub="Today the command line drafts and schedules. Your agent asks before it posts."
      actionsWidth="full"
      actions={<><Button shape="pill" size="lg" iconBubble="arrow-down-right">Install</Button><Button shape="pill" size="lg" variant="secondary" iconLeft="github">Read the source</Button></>}
      visual={
        <Thread label="The agent asks first" animate={false}>
          <ThreadMessage from="person" author="You"><Bubble align="end"><BubbleContent>Post the note tonight at 19:00.</BubbleContent></Bubble></ThreadMessage>
          <ThreadMessage><Confirmation title="Schedule the note at 19:00?" defaultStatus="approved" approvedNote="Approved by you" /></ThreadMessage>
        </Thread>
      }
    />
  );
}

// @demo Stage A drawing behind the hero
// One isometric block of the drawing: the faces come from the illustration tokens, every line is the ink.
function IsoBlock({ x, y, w, d, h, accent }) {
  const at = (u, v, z) => `${x + (u - v) * 0.866},${y + (u + v) * 0.5 - z}`;
  const face = accent ? 'accent' : 'face';
  const line = { stroke: 'var(--illustration-ink)', strokeWidth: 1.5, strokeLinejoin: 'round' };
  return (
    <g>
      <polygon points={[at(0, d, 0), at(w, d, 0), at(w, d, h), at(0, d, h)].join(' ')} fill={`var(--illustration-${face}-left)`} {...line} />
      <polygon points={[at(w, 0, 0), at(w, d, 0), at(w, d, h), at(w, 0, h)].join(' ')} fill={`var(--illustration-${face}-right)`} {...line} />
      <polygon points={[at(0, 0, h), at(w, 0, h), at(w, d, h), at(0, d, h)].join(' ')} fill={`var(--illustration-${face}-top)`} {...line} />
    </g>
  );
}

export function StageDemo() {
  const { Stage, Card, CardContent, Icon } = window.EfolusiDesignSystem_4ffc3d;
  const art = (
    <svg viewBox="0 0 800 360" width="800" height="360">
      <IsoBlock x={430} y={50} w={250} d={250} h={16} />
      <IsoBlock x={330} y={140} w={60} d={60} h={64} />
      <IsoBlock x={450} y={120} w={66} d={48} h={104} accent />
      <IsoBlock x={550} y={180} w={58} d={58} h={46} />
      <IsoBlock x={440} y={232} w={48} d={48} h={36} />
    </svg>
  );
  return (
    <Stage art={art} style={{ width: '100%', paddingBlock: 'var(--space-6)' }}>
      <div style={{ position: 'absolute', insetInlineStart: 'var(--space-4)', insetBlockStart: 'var(--space-4)', maxWidth: 240 }}>
        <Card>
          <CardContent style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', fontSize: 'var(--text-sm)' }}>
            <Icon name="shield-check" size={16} />
            web1 is protected
          </CardContent>
        </Card>
      </div>
    </Stage>
  );
}

// @demo FeatureCard On a product page
export function FeatureCardPage() {
  const { FeatureGrid, FeatureCard, Badge } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <FeatureGrid>
      <FeatureCard icon="terminal" title="One command line" body="Servers, databases and secrets behind one safe command." cta="Read the docs" href="#feature-page" />
      <FeatureCard icon="shield-check" title="A yes before it runs" body="Every protected step waits for your approval." />
      <FeatureCard icon="smartphone" title="Approve from your phone" body="Your phone shows the command; you allow it once." badge={<Badge variant="soon-accent" size="page" />} />
    </FeatureGrid>
  );
}

// @demo FeatureCard Three tones in a grid
export function FeatureCardDemo() {
  const { FeatureGrid, FeatureCard } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <FeatureGrid>
      <FeatureCard tone="peach" icon="package" title="Products" body="Seven tools, one account, all running on your machine." cta="See the portfolio" href="#products" />
      <FeatureCard tone="band" icon="coins" title="Token" body="Buyback and burn, visible on chain." cta="Read more" href="#token" />
      <FeatureCard tone="amber" icon="sparkles" title="Standard" body="Open source, self-hosted, private and secure." cta="About us" href="#about" />
    </FeatureGrid>
  );
}

// @demo FeatureCard Card tones for a product page
export function FeatureCardTones() {
  const { FeatureGrid, FeatureCard } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <FeatureGrid>
      <FeatureCard tone="cocoa" icon="send" title="Publish where you post" body="One post to every network at once." />
      <FeatureCard tone="copper" icon="calendar" title="Post on a schedule" body="A time you pick, or the next free slot." />
      <FeatureCard tone="sand" icon="badge-check" title="Know what went out" body="A live link for each post." />
      <FeatureCard tone="olive" icon="bot" title="Work with your AI agent" body="One command teaches your agent." />
    </FeatureGrid>
  );
}

// @demo FeatureCard Code inside a toned card
export function FeatureCardCode() {
  const { FeatureGrid, FeatureCard, PostCard, CodeBlock, Terminal } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <FeatureGrid>
      <FeatureCard tone="cocoa" icon="terminal" title="Install it in one line" body="The code block keeps its own surface on the card.">
        <CodeBlock lang="sh">curl -fsSL https://example.com/install.sh | sh</CodeBlock>
      </FeatureCard>
      <PostCard tone="sand" icon="key-round" label="web1" meta="protected">
        <Terminal host="web1" lines={[{ type: 'cmd', text: 'tool host exec web1 -- uptime' }, 'up 12 days', { type: 'success', text: 'ok' }]} />
      </PostCard>
    </FeatureGrid>
  );
}

// @demo IntegrationGrid Every integration with its state
// The scope of a command-line tool for servers: five groups, four parts not built yet.
const INTEGRATION_GROUPS = [
  { id: 'db', label: 'Databases' },
  { id: 'cache', label: 'Caches' },
  { id: 'queue', label: 'Message queues' },
  { id: 'store', label: 'Object storage' },
  { id: 'cluster', label: 'Clusters' },
];
const INTEGRATIONS = [
  { name: 'PostgreSQL', note: 'Query, back up and restore', group: 'db', mark: 'database', href: '#integration-grid' },
  { name: 'MySQL', note: 'Query, back up and restore', group: 'db', mark: 'database' },
  { name: 'MariaDB', note: 'Query and back up', group: 'db', mark: 'database' },
  { name: 'SQLite', note: 'Read a file on the server', group: 'db', mark: 'file', state: 'soon' },
  { name: 'Redis', note: 'Read keys and streams', group: 'cache', mark: 'layers' },
  { name: 'Valkey', note: 'Read keys and streams', group: 'cache', mark: 'layers' },
  { name: 'Memcached', note: 'Read and flush keys', group: 'cache', mark: 'layers', state: 'soon' },
  { name: 'Kafka', note: 'Peek at a topic', group: 'queue', mark: 'send' },
  { name: 'RabbitMQ', note: 'Peek at a queue', group: 'queue', mark: 'send' },
  { name: 'NATS JetStream', note: 'Peek at a stream', group: 'queue', mark: 'send' },
  { name: 'Amazon SQS', note: 'Peek at a queue', group: 'queue', mark: 'cloud', state: 'soon' },
  { name: 'S3-compatible storage', note: 'List, read and copy objects', group: 'store', mark: 'hard-drive' },
  { name: 'Google Cloud Storage', note: 'List and read objects', group: 'store', mark: 'cloud', state: 'soon' },
  { name: 'Kubernetes', note: 'Deploy, scale and read logs', group: 'cluster', mark: 'network' },
  { name: 'Docker Swarm', note: 'Deploy and read logs', group: 'cluster', mark: 'network' },
];

export function IntegrationGridDemo() {
  const { IntegrationGrid } = window.EfolusiDesignSystem_4ffc3d;
  return <IntegrationGrid label="Integrations" groups={INTEGRATION_GROUPS} items={INTEGRATIONS} id="integration-grid" />;
}

// @demo IntegrationGrid Groups side by side, vertical tiles
// A short list needs no filter: eight tracks, each group its span, each tile its share of the group.
export function IntegrationGridSideBySide() {
  const { IntegrationGrid } = window.EfolusiDesignSystem_4ffc3d;
  const groups = [
    { id: 'db', label: 'Databases', icon: 'database', span: 8 },
    { id: 'queue', label: 'Message queues', icon: 'send', span: 6, itemSpan: 2 },
    { id: 'store', label: 'Object storage', icon: 'hard-drive', span: 2, itemSpan: 2 },
  ];
  const items = [
    { name: 'PostgreSQL', note: 'Query, back up and restore.', group: 'db', mark: 'database' },
    { name: 'MySQL', note: 'Query, back up and restore.', group: 'db', mark: 'database' },
    { name: 'MariaDB', note: 'Query and back up.', group: 'db', mark: 'database' },
    { name: 'SQLite', group: 'db', mark: 'file', state: 'soon' },
    { name: 'Oracle', group: 'db', mark: 'database', state: 'soon' },
    { name: 'SQL Server', group: 'db', mark: 'database', state: 'soon' },
    { name: 'CockroachDB', group: 'db', mark: 'database', state: 'soon' },
    { name: 'ClickHouse', group: 'db', mark: 'database', state: 'soon' },
    { name: 'Kafka', group: 'queue', mark: 'send', state: 'soon' },
    { name: 'RabbitMQ', group: 'queue', mark: 'send', state: 'soon' },
    { name: 'More queues', group: 'queue', mark: 'plus', state: 'soon', edge: 'dashed' },
    { name: 'S3-compatible storage', note: 'List, read and copy objects.', group: 'store', mark: 'hard-drive' },
  ];
  return (
    <IntegrationGrid
      label="Integrations" filter={false} columns={8} arrange="side" groupStyle="label" tile="stack"
      states="both" tint badgeIcons groups={groups} items={items}
    />
  );
}

// @demo IntegrationGrid Group cards with a state filter
// Three tracks, a group card that spans two, a count on each card, a code line under each item, and "And many more".
export function IntegrationGridCards() {
  const { IntegrationGrid } = window.EfolusiDesignSystem_4ffc3d;
  const groups = [
    { id: 'db', label: 'Databases', icon: 'database', description: 'Ask, back up and restore, on the server.', tone: 'cocoa', span: 2, more: true },
    { id: 'cache', label: 'Caches', icon: 'layers', description: 'Read and flush keys.', tone: 'sand', more: true },
    { id: 'queue', label: 'Message queues', icon: 'send', description: 'Peek at what waits.', more: true },
  ];
  const items = [
    { name: 'Query a database', code: 'db query', group: 'db' },
    { name: 'Back up a database', code: 'db backup', group: 'db' },
    { name: 'Restore a backup', code: 'db restore', group: 'db' },
    { name: 'List the tables', code: 'db tables', group: 'db' },
    { name: 'Read a key', code: 'cache get', group: 'cache' },
    { name: 'Flush keys', code: 'cache flush', group: 'cache' },
    { name: 'Peek at a topic', group: 'queue', state: 'soon' },
  ];
  return (
    <IntegrationGrid
      label="Find a command" columns={3} arrange="side" groupStyle="card" tile="list" groupCount
      filter={{ states: true, tallies: false, count: false, legend: false }}
      labels={{ search: 'Find a command', placeholder: 'query, backup, flush' }}
      groups={groups} items={items}
    />
  );
}

// @demo IntegrationGrid In Indonesian
export function IntegrationGridIndonesian() {
  const { IntegrationGrid } = window.EfolusiDesignSystem_4ffc3d;
  const groups = [
    { id: 'db', label: 'Basis data' },
    { id: 'cache', label: 'Cache' },
    { id: 'queue', label: 'Antrean pesan' },
  ];
  const items = [
    { name: 'PostgreSQL', note: 'Kueri, cadangkan dan pulihkan', group: 'db', mark: 'database' },
    { name: 'MySQL', note: 'Kueri, cadangkan dan pulihkan', group: 'db', mark: 'database' },
    { name: 'SQLite', note: 'Baca berkas di server', group: 'db', mark: 'file', state: 'soon' },
    { name: 'Redis', note: 'Baca kunci dan aliran', group: 'cache', mark: 'layers' },
    { name: 'Memcached', note: 'Baca dan kosongkan kunci', group: 'cache', mark: 'layers', state: 'soon' },
    { name: 'Kafka', note: 'Intip sebuah topik', group: 'queue', mark: 'send' },
    { name: 'Amazon SQS', note: 'Intip sebuah antrean', group: 'queue', mark: 'cloud', state: 'soon' },
  ];
  return <IntegrationGrid label="Integrasi" lang="id" groups={groups} items={items} />;
}

// @demo FeatureMatrix Plans compared by group
export function FeatureMatrixDemo() {
  const { FeatureMatrix } = window.EfolusiDesignSystem_4ffc3d;
  const plans = [
    { id: 'free', name: 'Free', note: 'One person' },
    { id: 'team', name: 'Team', note: 'Up to 20 people' },
    { id: 'company', name: 'Company', note: 'Your own server' },
  ];
  const groups = [
    { id: 'servers', label: 'Servers' },
    { id: 'people', label: 'People' },
    { id: 'audit', label: 'Audit' },
  ];
  const features = [
    { name: 'Servers', group: 'servers', values: { free: '3', team: '50', company: 'No limit' } },
    { name: 'Databases and caches', group: 'servers', values: { free: true, team: true, company: true } },
    { name: 'Kubernetes clusters', group: 'servers', values: { free: false, team: true, company: true } },
    { name: 'Approve from your phone', group: 'people', values: { free: 'soon', team: 'soon', company: 'soon' } },
    { name: 'Single sign-on', note: 'SAML and OIDC', group: 'people', values: { free: false, team: false, company: true } },
    { name: 'Audit log', group: 'audit', values: { free: '7 days', team: '90 days', company: '1 year' } },
    { name: 'Log export', group: 'audit', values: { free: false, team: 'soon', company: 'soon' } },
  ];
  return <FeatureMatrix label="Compare plans" plans={plans} groups={groups} features={features} />;
}

// @demo FeatureMatrix Eleven columns, compact, in groups
// Channels side by side: each column takes the width of its words, a Coming soon cell is a clock, groups head the columns.
export function FeatureMatrixCompact() {
  const { FeatureMatrix } = window.EfolusiDesignSystem_4ffc3d;
  const names = ['Web', 'Email', 'Chat', 'Folder', 'Phone', 'Tablet', 'Watch', 'TV', 'Car', 'Kiosk', 'Printer'];
  const plans = names.map((name, i) => ({ id: `c${i}`, name, group: i < 4 ? 'on' : 'soon', state: i < 4 ? 'available' : 'soon' }));
  const planGroups = [{ id: 'on', label: 'Available', state: 'available' }, { id: 'soon', label: 'Coming soon' }];
  const row = (name, at) => ({ name, values: Object.fromEntries(plans.map((p, i) => [p.id, at(i)])) });
  const features = [
    row('Send', (i) => (i < 4 ? true : 'soon')),
    row('Schedule', (i) => (i < 4 ? true : i > 8 ? false : 'soon')),
    row('Read replies', (i) => (i === 3 ? false : 'soon')),
  ];
  return <FeatureMatrix label="Capabilities by channel" size="compact" planGroups={planGroups} plans={plans} features={features} />;
}

// @demo FeatureMatrix In Indonesian, two plans
export function FeatureMatrixIndonesian() {
  const { FeatureMatrix } = window.EfolusiDesignSystem_4ffc3d;
  const plans = [
    { id: 'free', name: 'Gratis' },
    { id: 'team', name: 'Tim' },
  ];
  const features = [
    { name: 'Server', values: { free: '3', team: '50' } },
    { name: 'Persetujuan dari ponsel', values: { free: 'soon', team: 'soon' } },
    { name: 'Log audit', values: { free: false, team: true } },
  ];
  return <FeatureMatrix label="Bandingkan paket" lang="id" plans={plans} features={features} defaultPlan="team" />;
}

// @demo Marquee Labels with a pause button
export function MarqueeDemo() {
  const { Marquee } = window.EfolusiDesignSystem_4ffc3d;
  return <Marquee label="What we build" items={['Open source', 'Self-hosted', 'Private', 'Secure', 'Cloud', 'Commercial']} />;
}

// @demo Reveal Staggered cards
export function RevealDemo() {
  const { Reveal, FeatureGrid, FeatureCard } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <FeatureGrid>
      <Reveal><FeatureCard tone="peach" icon="package" title="Products" body="Seven tools, one account." /></Reveal>
      <Reveal><FeatureCard tone="band" icon="coins" title="Token" body="Buyback and burn." /></Reveal>
      <Reveal><FeatureCard tone="amber" icon="sparkles" title="Standard" body="Open source first." /></Reveal>
    </FeatureGrid>
  );
}

// @demo Counter Stat figures that count up
export function CounterDemo() {
  const { Counter } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <div style={{ display: 'flex', gap: 'var(--space-8)', flexWrap: 'wrap', fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)' }}>
      <Counter value={12400} locale="en" />
      <Counter value={0.98} format={{ style: 'percent' }} locale="en" />
      <Counter value={7} />
    </div>
  );
}

// @demo ThemeToggle One button, three states
export function ThemeToggleDemo() {
  const { ThemeToggle } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
      <ThemeToggle />
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>Click to switch between Light and Dark. The page theme changes with it.</span>
    </div>
  );
}

// @demo LanguageSwitch Two languages, the current one marked, two sizes
export function LanguageSwitchDemo() {
  const { LanguageSwitch } = window.EfolusiDesignSystem_4ffc3d;
  const languages = [
    { code: 'id', label: 'ID', href: '#id', name: 'Bahasa Indonesia' },
    { code: 'en', label: 'EN', href: '#en', name: 'English' },
  ];
  return (
    <div style={{ display: 'flex', gap: 'var(--space-6)', alignItems: 'center', flexWrap: 'wrap' }}>
      <LanguageSwitch languages={languages} current="en" />
      <LanguageSwitch languages={languages} current="id" size="sm" lang="id" />
    </div>
  );
}

// @demo SiteHeader Links and the header tools
export function SiteHeaderDemo() {
  const { SiteHeader } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <SiteHeader
      style={{ position: 'relative' }}
      brand="Komando"
      brandHref="#"
      links={[
        { label: 'Product', href: '#product', current: true },
        { label: 'Pricing', href: '#pricing' },
        { label: 'Compare', href: '#compare' },
        { label: 'Docs', href: 'https://github.com/efolusi', offsite: 'GitHub' },
      ]}
      fold={900}
      tools={{
        language: { code: 'id', href: '#id' },
        github: 'https://github.com/efolusi',
        primary: { label: 'Download', href: '#download' },
      }}
      skipHref="#docs"
    />
  );
}

// @demo SiteHeader In Indonesian, with Sign in and no repository
export function SiteHeaderIdDemo() {
  const { SiteHeader } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <SiteHeader
      style={{ position: 'relative' }}
      lang="id"
      brand="Efolusi"
      brandHref="#"
      links={[{ label: 'Produk', href: '#produk', current: true }, { label: 'Tentang', href: '#tentang' }]}
      tools={{
        language: { code: 'en', href: '#en' },
        account: { label: 'Masuk', href: '#masuk' },
        primary: { label: 'Hubungi kami', href: '#kontak' },
      }}
      skipHref="#produk"
    />
  );
}

// @demo SiteHeaderTools The four tools in their order
export function SiteHeaderToolsDemo() {
  const { SiteHeaderTools } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <SiteHeaderTools
      language={{ code: 'id', href: '#id' }}
      github="https://github.com/efolusi"
      primary={{ label: 'Download', href: '#download' }}
    />
  );
}

// @demo SiteFooter Columns, socials, legal row and language switch
export function SiteFooterDemo() {
  const { SiteFooter, LanguageSwitch, Icon } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <SiteFooter
      brand="Komando"
      brandHref="#"
      tagline="Manage servers safely, from the terminal or your agent."
      socials={[{ label: 'GitHub', href: 'https://github.com/efolusi', icon: <Icon name="github" size={20} aria-hidden="true" /> }]}
      columns={[{ heading: 'Product', links: [{ label: 'Docs', href: '#docs' }, { label: 'Pricing', href: '#pricing' }] }]}
      name="Efolusi"
      legal={[{ label: 'Terms', href: '#terms' }, { label: 'Privacy notice', href: '#privacy' }]}
      languageSwitch={<LanguageSwitch size="sm" current="en" languages={[{ code: 'id', label: 'ID', href: '#id', name: 'Bahasa Indonesia' }, { code: 'en', label: 'EN', href: '#en', name: 'English' }]} />}
      bottom={<span>Apache-2.0 licensed.</span>}
    />
  );
}

// @demo LegalDocument Terms with contents
export function LegalDocumentDemo() {
  const { LegalDocument } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <LegalDocument
      lang="en"
      title="Terms"
      meta="Effective 20 November 2026"
      contentsLabel="Contents"
      backLink={{ label: 'Back to home', href: '#' }}
      intro={['These terms cover your use of the service. Payments are handled by **pay**, see [refunds](#refunds).']}
      sections={[
        { id: 'accounts', head: 'Your account', blocks: ['You keep your sign-in details private.'] },
        { id: 'refunds', head: 'Refunds', blocks: [{ ul: ['Ask within 14 days.', 'We answer within 3 working days.'] }] },
      ]}
    />
  );
}
