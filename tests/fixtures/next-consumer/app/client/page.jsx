'use client';
// A client component that imports from the root barrel, the way sso web and the site do today.
import { Button, Input, Badge, Card, Tabs } from '@efolusi/meridian';

export default function Page() {
  return (
    <main>
      <Card>
        <Badge>root barrel</Badge>
        <Input aria-label="Name" />
        <Button>Save</Button>
      </Card>
      <Tabs />
    </main>
  );
}
