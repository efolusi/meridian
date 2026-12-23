// A Server Component that imports Meridian's components and renders them as elements: the case the framework guide promises
// ("importing one into a Server Component is not a build error"). Every module here carries 'use client', so Next treats each
// import as a client reference; the build fails if a module cannot be one.
import { Divider } from '@efolusi/meridian/display/Divider.js';
import { Kbd } from '@efolusi/meridian/display/Kbd.js';
import { Card } from '@efolusi/meridian/display/Card.js';
import { Badge } from '@efolusi/meridian/display/Badge.js';
import { Spinner } from '@efolusi/meridian/feedback/Spinner.js';
import { Alert } from '@efolusi/meridian/feedback/Alert.js';
import { Label } from '@efolusi/meridian/forms/Label.js';
import { IconButton } from '@efolusi/meridian/forms/IconButton.js';
import { Stat } from '@efolusi/meridian/data/Stat.js';
import { StatusDot } from '@efolusi/meridian/data/StatusDot.js';
import { Skeleton } from '@efolusi/meridian/data/Skeleton.js';
import { Button } from '@efolusi/meridian/forms/Button.js';
import { plusGlyph } from '@efolusi/meridian/icons/plus.js';

export default function Page() {
  return (
    <main>
      <Card>
        <Badge>server</Badge>
        <Divider />
        <Kbd>K</Kbd>
        <Label>Name</Label>
        <Spinner />
        <StatusDot />
        <Skeleton />
        <Stat label="Runs" value="12" />
        <Alert>Rendered on the server</Alert>
        <IconButton icon={plusGlyph} label="Add" />
        <Button>Client component as an element</Button>
      </Card>
    </main>
  );
}
