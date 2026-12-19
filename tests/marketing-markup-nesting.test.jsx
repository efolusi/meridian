import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Thread, ThreadMessage } from '../components/marketing/Thread.jsx';
import { PostCard } from '../components/marketing/PostCard.jsx';
import { FeatureCard } from '../components/marketing/FeatureCard.jsx';
import { Section } from '../components/marketing/Section.jsx';
import { Hero } from '../components/marketing/Hero.jsx';
import { ToolCall } from '../components/ai/ToolCall.jsx';
import { Bubble, BubbleContent } from '../components/ai/Bubble.jsx';
import { Confirmation } from '../components/ai/Confirmation.jsx';
import { Badge } from '../components/display/Badge.jsx';
import { Button } from '../components/forms/Button.jsx';

// A p, a span or a button may hold phrasing content only. React builds the DOM with createElement, so a div inside a p
// renders in the browser and only warns in development; a server-rendered page is parsed by the HTML parser, which closes
// the p before the div and moves the rest of the card out of it.
const FLOW = [
  'address',
  'article',
  'aside',
  'blockquote',
  'details',
  'dialog',
  'div',
  'dl',
  'fieldset',
  'figure',
  'footer',
  'form',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hr',
  'li',
  'main',
  'menu',
  'nav',
  'ol',
  'p',
  'pre',
  'section',
  'table',
  'ul',
];
const PHRASING_ONLY = ['p', 'span', 'button', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'];

function misplaced(container) {
  const bad = [];
  for (const outer of PHRASING_ONLY) {
    for (const el of container.querySelectorAll(FLOW.map((f) => `${outer} ${f}`).join(','))) {
      bad.push(
        `${el.tagName.toLowerCase()}.${el.className || '(no class)'} inside ${outer}.${el.closest(outer).className || '(no class)'}`,
      );
    }
  }
  return bad;
}

// Art as a page passes it: a block, which is what the docs demos and the lift pages give.
const art = <div style={{ aspectRatio: '4 / 3' }} />;
const facts = [
  { label: 'Needs', value: 'A bot token' },
  { label: 'Images', value: 'Listed as file paths' },
];

const postCards = {
  'post with media and chip': (
    <PostCard
      tone="cocoa"
      icon="message-square"
      label="Mastodon"
      meta={<Badge variant="secondary">@you</Badge>}
      text="Version 0.2 is out."
      media={art}
      mediaAlt="The mark"
      footer="Image with alt text"
      facts={facts}
    />
  ),
  'post with media, no chip': (
    <PostCard label={<code>launch</code>} text="Version 0.2 is out." media={art} mediaAlt="The mark" altChip={false} />
  ),
  'file with text': (
    <PostCard
      variant="file"
      tone="olive"
      icon="folder"
      fileName="launch.md"
      text={'---\npost: launch\n---'}
      footer="One Markdown file"
      facts={facts}
    />
  ),
  'compact post with media': (
    <PostCard
      size="compact"
      tone="sand"
      icon="at-sign"
      label="Bluesky"
      text="Version 0.2 is out."
      media={art}
      mediaAlt="The mark"
      footer="Image with alt text"
    />
  ),
  'compact post with media, no chip': (
    <PostCard
      size="compact"
      label="Bluesky"
      text="Version 0.2 is out."
      media={art}
      mediaAlt="The mark"
      altChip={false}
      footer="Image with alt text"
    />
  ),
  'compact post without media': (
    <PostCard
      size="compact"
      tone="copper"
      icon="send"
      label="Telegram"
      text="Version 0.2 is out."
      footer="Image listed as a file path"
      facts={facts}
    />
  ),
  'compact file': (
    <PostCard
      size="compact"
      variant="file"
      tone="olive"
      icon="folder"
      label="Folder"
      fileName="launch.md"
      footer="One Markdown file"
    />
  ),
};

describe('the marketing parts keep flow content out of p, span and button', () => {
  it.each(Object.entries(postCards))('PostCard: %s', (_name, card) => {
    const { container } = render(card);
    expect(misplaced(container)).toEqual([]);
  });

  it('Thread and ThreadMessage, with the parts a thread holds', () => {
    const { container } = render(
      <Thread label="The agent asks first">
        <ThreadMessage from="person" author="You">
          <Bubble align="end">
            <BubbleContent>Post the note tonight.</BubbleContent>
          </Bubble>
        </ThreadMessage>
        <ThreadMessage author="Your agent" icon="bot">
          <Bubble variant="secondary">
            <BubbleContent>Here is the draft.</BubbleContent>
          </Bubble>
          <PostCard
            label={<code>launch</code>}
            meta={<Badge variant="secondary">Example post</Badge>}
            text="Version 0.2 is out."
            media={art}
            mediaAlt="The mark"
            altChip={false}
          />
        </ThreadMessage>
        <ThreadMessage>
          <Confirmation title="Schedule launch at 19:00?" defaultStatus="approved" approvedNote="Approved by you" />
        </ThreadMessage>
        <ThreadMessage>
          <ToolCall
            name="post schedule"
            summary='launch --at "19:00" --yes'
            status="success"
            icon="terminal"
            result="Scheduled."
          />
        </ThreadMessage>
      </Thread>,
    );
    expect(misplaced(container)).toEqual([]);
  });

  it('Hero with a visual and full-width actions, on the strong band', () => {
    const { container } = render(
      <Section tone="band-strong">
        <Hero
          align="start"
          actionsWidth="full"
          title="Post from your own computer."
          sub="What it does today."
          actions={[
            <Button key="a" iconRight="arrow-down-right">
              Install
            </Button>,
            <Button key="b" variant="secondary">
              Read the source
            </Button>,
          ]}
          visual={
            <Thread label="t">
              <ThreadMessage author="Your agent">Here is the draft.</ThreadMessage>
            </Thread>
          }
        />
      </Section>,
    );
    expect(misplaced(container)).toEqual([]);
  });

  it.each(['cocoa', 'copper', 'sand', 'olive'])('FeatureCard tone %s, as a card and as a link', (tone) => {
    const { container } = render(
      <>
        <FeatureCard tone={tone} icon="bot" title="Work with your AI agent" body="One command teaches your agent." />
        <FeatureCard
          tone={tone}
          icon="bot"
          title="Work with your AI agent"
          body="One command teaches your agent."
          href="#agent"
        />
      </>,
    );
    expect(misplaced(container)).toEqual([]);
  });

  it('ToolCall with a summary, open and closed', () => {
    const { container } = render(
      <>
        <ToolCall
          name="post schedule"
          summary='launch --at "19:00" --yes'
          status="success"
          defaultOpen
          result="Scheduled."
        />
        <ToolCall name="post schedule" summary="launch" status="busy" />
      </>,
    );
    expect(misplaced(container)).toEqual([]);
  });

  it('the check itself finds a block inside a paragraph', () => {
    const { container } = render(
      <p className="x">
        <span>
          <div className="y" />
        </span>
      </p>,
    );
    expect(misplaced(container)).toEqual(['div.y inside p.x', 'div.y inside span.(no class)']);
  });
});
