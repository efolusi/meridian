import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { Thread, ThreadMessage } from '../components/marketing/Thread.jsx';
import { PostCard } from '../components/marketing/PostCard.jsx';
import { FeatureCard } from '../components/marketing/FeatureCard.jsx';
import { Section } from '../components/marketing/Section.jsx';
import { ToolCall } from '../components/ai/ToolCall.jsx';

const cssOf = (file) => {
  const src = readFileSync(file, 'utf8');
  return src.slice(src.indexOf('const CSS = `') + 13, src.indexOf('`;'));
};

describe('Thread', () => {
  it('is one named group of messages, each with its author as a label', () => {
    render(
      <Thread label="The agent asks first">
        <ThreadMessage from="person" author="You">
          Post the note tonight.
        </ThreadMessage>
        <ThreadMessage from="agent" author="Your agent">
          Here is the draft.
        </ThreadMessage>
      </Thread>,
    );
    const group = screen.getByRole('group', { name: 'The agent asks first' });
    expect(group.getAttribute('data-slot')).toBe('thread');
    const messages = within(group).getAllByRole('listitem');
    expect(messages).toHaveLength(2);
    expect(within(messages[0]).getByText('You')).toBeTruthy();
    expect(messages[0].getAttribute('data-from')).toBe('person');
    expect(messages[1].getAttribute('data-from')).toBe('agent');
  });

  it('numbers each message for the entrance and lets a thread rest without it', () => {
    const { rerender } = render(
      <Thread label="t" data-testid="t">
        <ThreadMessage from="person">a</ThreadMessage>
        <ThreadMessage from="agent">b</ThreadMessage>
        <ThreadMessage from="agent">c</ThreadMessage>
      </Thread>,
    );
    const items = screen.getAllByRole('listitem');
    // The entrance order comes from nth-child in the stylesheet, not a style attribute.
    expect(items.every((li) => !li.hasAttribute('style'))).toBe(true);
    expect(screen.getByTestId('t').hasAttribute('data-animate')).toBe(true);
    rerender(
      <Thread label="t" data-testid="t" animate={false}>
        <ThreadMessage from="agent">a</ThreadMessage>
      </Thread>,
    );
    expect(screen.getByTestId('t').hasAttribute('data-animate')).toBe(false);
  });

  it('a message without an author shows no label, and an unknown sender is the agent', () => {
    render(
      <Thread label="t">
        <ThreadMessage from="robot">Done.</ThreadMessage>
      </Thread>,
    );
    const li = screen.getByRole('listitem');
    expect(li.getAttribute('data-from')).toBe('agent');
    expect(li.querySelector('.ef-thread__who')).toBeNull();
  });

  it('under reduced motion the entrance is the shared opacity fade, so no message moves', () => {
    const css = cssOf('components/marketing/Thread.jsx');
    const calm = css.slice(css.indexOf('@media (prefers-reduced-motion:reduce)'));
    expect(css).toContain('animation:ef-thread-deal');
    expect(calm).toContain(
      '.ef-thread[data-animate] .ef-thread__msg{--ef-motion-guard:var(--dur-fast);animation-name:ef-reduce-fade}',
    );
    // Hidden only inside the keyframe's from-step: no rule hides a message at rest.
    expect(css.replace(/@keyframes[^{]*\{[^{}]*\{[^}]*\}\}/g, '')).not.toMatch(/opacity:0[;}]/);
  });

  it('forwards refs, classes and native props on both parts', () => {
    const a = React.createRef();
    const b = React.createRef();
    render(
      <Thread ref={a} label="t" className="x">
        <ThreadMessage ref={b} from="agent" className="y">
          m
        </ThreadMessage>
      </Thread>,
    );
    expect(a.current.className).toContain('x');
    expect(b.current.className).toContain('y');
  });
});

describe('PostCard', () => {
  it('shows a post: label, meta, text and media named by its alt text, with an ALT chip', () => {
    render(
      <PostCard
        label="launch"
        meta="Example post"
        text="Kongkow 0.2 is out."
        media={<span>art</span>}
        mediaAlt="The megaphone mark"
      />,
    );
    const card = screen.getByRole('article');
    expect(card.getAttribute('data-variant')).toBe('post');
    expect(within(card).getByText('Kongkow 0.2 is out.')).toBeTruthy();
    expect(within(card).getByRole('img', { name: 'The megaphone mark' })).toBeTruthy();
    expect(within(card).getByText('ALT')).toBeTruthy();
  });

  it('drops the chip when altChip is false, and has no media without mediaAlt', () => {
    const { rerender } = render(<PostCard text="t" media={<span>art</span>} mediaAlt="Mark" altChip={false} />);
    expect(screen.queryByText('ALT')).toBeNull();
    rerender(<PostCard text="t" media={<span>art</span>} />);
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('shows a file as its name and its text in a block that keeps line breaks', () => {
    render(<PostCard variant="file" fileName="20261219T114828Z_launch.md" text={'---\npost: launch\n---'} />);
    const card = screen.getByRole('article');
    expect(card.getAttribute('data-variant')).toBe('file');
    expect(within(card).getByText('20261219T114828Z_launch.md')).toBeTruthy();
    expect(card.querySelector('pre').textContent).toBe('---\npost: launch\n---');
  });

  it('a file card with a label keeps the label in the head', () => {
    render(<PostCard variant="file" label="Folder" meta="~/site/posts" fileName="launch.md" text="x" />);
    expect(screen.getByRole('article').querySelector('.ef-postcard__label').textContent).toBe('Folder');
  });

  it('takes a card tone from the tokens and ignores an unknown one', () => {
    const { rerender } = render(<PostCard tone="cocoa" icon="message-square" label="Mastodon" text="t" />);
    expect(screen.getByRole('article').getAttribute('data-tone')).toBe('cocoa');
    rerender(<PostCard tone="violet" text="t" />);
    expect(screen.getByRole('article').hasAttribute('data-tone')).toBe(false);
  });
});

describe('FeatureCard card tones', () => {
  it.each(['cocoa', 'copper', 'sand', 'olive'])('accepts the %s tone', (tone) => {
    render(<FeatureCard tone={tone} icon="send" title="Publish" body="Once, everywhere." />);
    expect(screen.getByText('Publish').closest('[data-slot="feature-card"]').getAttribute('data-tone')).toBe(tone);
  });

  it('paints each new tone and its icon disc from its own tokens', () => {
    const css = cssOf('components/marketing/FeatureCard.jsx');
    for (const tone of ['cocoa', 'copper', 'sand', 'olive']) {
      expect(css).toContain(
        `.ef-feature-card[data-tone="${tone}"]{background:var(--tone-${tone}-fill);color:var(--tone-${tone}-on-fill);border-color:var(--tone-${tone}-outline)}`,
      );
      expect(css).toContain(
        `.ef-feature-card[data-tone="${tone}"] .ef-feature-card__icon{border-radius:var(--radius-full);background:var(--tone-${tone}-disc);color:var(--tone-${tone}-on-disc)}`,
      );
    }
  });
});

describe('Section on the strong band', () => {
  it('accepts band-strong and keeps band and default', () => {
    const { rerender } = render(
      <Section tone="band-strong" data-testid="s">
        x
      </Section>,
    );
    expect(screen.getByTestId('s').getAttribute('data-tone')).toBe('band-strong');
    rerender(
      <Section tone="band" data-testid="s">
        x
      </Section>,
    );
    expect(screen.getByTestId('s').getAttribute('data-tone')).toBe('band');
  });

  it('dims a disabled primary button on the band, and leaves a loading one alone', () => {
    const css = cssOf('components/marketing/Section.jsx');
    expect(css).toContain(
      '.ef-section[data-tone="band-strong"] .ef-btn--primary:is(:disabled,[aria-disabled="true"],[data-disabled]):not([data-loading]){opacity:.45}',
    );
  });

  it("gives every muted text of a hero the band's muted colour", () => {
    const muted = [
      ...cssOf('components/marketing/Hero.jsx').matchAll(
        /(\.ef-hero__[\w-]+)\{[^}]*[;{]?color:var\(--text-(?:muted|secondary)\)/g,
      ),
    ].map((m) => m[1]);
    expect(muted).toEqual(expect.arrayContaining(['.ef-hero__sub', '.ef-hero__proof']));
    const rule = cssOf('components/marketing/Section.jsx').match(
      /\.ef-section\[data-tone="band-strong"\] :is\(([^)]*)\)\{color:var\(--tone-band-strong-muted\)\}/,
    );
    expect(rule?.[1].split(',').sort()).toEqual([...new Set(muted)].sort());
  });

  it('gives a primary button its own fill on the band and a secondary button the band edge', () => {
    const css = cssOf('components/marketing/Section.jsx');
    expect(css).toContain(
      '.ef-section[data-tone="band-strong"]{background:var(--tone-band-strong-fill);color:var(--tone-band-strong-on-fill)}',
    );
    expect(css).toMatch(
      /\.ef-section\[data-tone="band-strong"\] \.ef-btn--primary\{[^}]*background:var\(--tone-band-strong-action\)[^}]*border-color:var\(--tone-band-strong-action\)[^}]*color:var\(--tone-band-strong-on-action\)/,
    );
    expect(css).toMatch(
      /\.ef-section\[data-tone="band-strong"\] \.ef-btn--secondary\{[^}]*border-color:var\(--tone-band-strong-edge\)/,
    );
  });
});

describe('ToolCall summary', () => {
  it('puts a summary under the name, inside the head button, and leaves the head as it was without one', () => {
    const args = 'launch --to mastodon,bluesky --at "2026-12-19 19:00" --yes';
    const { rerender } = render(<ToolCall name="kongkow post schedule" status="success" summary={args} />);
    const head = screen.getByRole('button');
    expect(within(head).getByText(args).className).toContain('ef-toolcall__summary');
    expect(head.querySelector('.ef-toolcall__label').firstChild.textContent).toBe('kongkow post schedule');
    rerender(<ToolCall name="search" status="success" />);
    expect(screen.getByRole('button').querySelector('.ef-toolcall__summary')).toBeNull();
  });

  it('keeps the state on the first line: the label column can shrink and the state cannot', () => {
    const css = cssOf('components/ai/ToolCall.jsx');
    expect(css).toMatch(/\.ef-toolcall__label\{[^}]*min-width:0/);
    expect(css).toMatch(/\.ef-toolcall__state\{[^}]*flex:none/);
    expect(css).toMatch(/\.ef-toolcall__summary\{[^}]*overflow-wrap:anywhere/);
    expect(css).toContain('.ef-toolcall__head:has(.ef-toolcall__summary){align-items:flex-start}');
  });
});

describe('PostCard facts and the compact size', () => {
  it('lists facts as terms after the footer line', () => {
    render(
      <PostCard
        label="Telegram"
        text="t"
        footer="Image listed as a file path"
        facts={[
          { label: 'Needs', value: 'A bot token' },
          { label: 'Images', value: 'As file paths' },
        ]}
      />,
    );
    const card = screen.getByRole('article');
    const dl = card.querySelector('dl.ef-postcard__facts');
    expect([...dl.querySelectorAll('dt')].map((d) => d.textContent)).toEqual(['Needs', 'Images']);
    expect(
      card.querySelector('.ef-postcard__foot').compareDocumentPosition(dl) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('a compact post shows the picture as a thumbnail in one row with its ALT chip and the footer line', () => {
    render(
      <PostCard
        size="compact"
        label="Mastodon"
        text="t"
        media={<span>art</span>}
        mediaAlt="Mark"
        footer="Image with alt text"
      />,
    );
    const card = screen.getByRole('article');
    expect(card.getAttribute('data-size')).toBe('compact');
    const row = card.querySelector('.ef-postcard__row');
    expect(row.querySelector('[role="img"]').getAttribute('aria-label')).toBe('Mark');
    expect(row.textContent).toContain('ALT');
    expect(row.textContent).toContain('Image with alt text');
    expect(card.querySelectorAll('.ef-postcard__foot')).toHaveLength(0);
  });

  it('a compact file shows its file name in place of the file text', () => {
    render(<PostCard size="compact" variant="file" label="Folder" fileName="launch.md" text={'---\npost: launch'} />);
    const card = screen.getByRole('article');
    expect(card.querySelector('pre')).toBeNull();
    expect(card.querySelector('.ef-postcard__file').textContent).toBe('launch.md');
  });

  it('clamps compact text to two lines', () => {
    const css = cssOf('components/marketing/PostCard.jsx');
    expect(css).toMatch(/\.ef-postcard\[data-size="compact"\] \.ef-postcard__text\{[^}]*-webkit-line-clamp:2/);
  });
});
