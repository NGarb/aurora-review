import { useState } from 'react';
import { Landing } from './screens/Landing';
import { NewDeal } from './screens/NewDeal';
import { Workspace } from './screens/Workspace';
import { Guide } from './screens/Guide';

type Screen = { name: 'landing' } | { name: 'workspace'; dealId: string } | { name: 'new' } | { name: 'guide' };

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'landing' });
  const home = () => setScreen({ name: 'landing' });
  const open = (dealId: string) => setScreen({ name: 'workspace', dealId });
  if (screen.name === 'workspace') return <Workspace dealId={screen.dealId} onBack={home} />;
  if (screen.name === 'new') return <NewDeal onDone={home} />;
  if (screen.name === 'guide') return <Guide onOpenKaroo={() => open('AUR-2026-0412')} onBack={home} />;
  return <Landing onOpen={open} onNew={() => setScreen({ name: 'new' })} onGuide={() => setScreen({ name: 'guide' })} />;
}
