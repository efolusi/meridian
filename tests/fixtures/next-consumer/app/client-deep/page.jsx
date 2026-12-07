'use client';
// The same names, each through its own module: the deep path the package already documents.
import { Button } from '@efolusi/meridian/forms/Button.js';
import { Input } from '@efolusi/meridian/forms/Input.js';
import { Badge } from '@efolusi/meridian/display/Badge.js';
import { Card } from '@efolusi/meridian/display/Card.js';
import { Tabs } from '@efolusi/meridian/navigation/Tabs.js';

export default function Page() {
  return (
    <main>
      <Card>
        <Badge>deep paths</Badge>
        <Input aria-label="Name" />
        <Button>Save</Button>
      </Card>
      <Tabs />
    </main>
  );
}
