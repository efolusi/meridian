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

// @demo SiteHeader Links, language switch and actions
export function SiteHeaderDemo() {
  const { SiteHeader, Button, ThemeToggle, LanguageSwitch } = window.EfolusiDesignSystem_4ffc3d;
  return (
    <SiteHeader
      style={{ position: 'relative' }}
      brand="Komando"
      brandHref="#"
      links={[{ label: 'Docs', href: '#docs', current: true }, { label: 'Pricing', href: '#pricing' }, { label: 'Changelog', href: '#changelog' }]}
      languageSwitch={<LanguageSwitch current="en" languages={[{ code: 'id', label: 'ID', href: '#id', name: 'Bahasa Indonesia' }, { code: 'en', label: 'EN', href: '#en', name: 'English' }]} />}
      themeToggle={<ThemeToggle />}
      actions={<Button shape="pill" size="sm">Get in touch</Button>}
      skipHref="#docs"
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
