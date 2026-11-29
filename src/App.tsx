import { useState } from 'react';
import { Landing } from './screens/Landing';
import { NewDeal } from './screens/NewDeal';
import { Workspace } from './screens/Workspace';

type Screen = { name: 'landing' } | { name: 'workspace'; dealId: string } | { name: 'new' };

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'landing' });
  const home = () => setScreen({ name: 'landing' });
  const open = (dealId: string) => setScreen({ name: 'workspace', dealId });
  if (screen.name === 'workspace') return <Workspace dealId={screen.dealId} onBack={home} />;
  if (screen.name === 'new') return <NewDeal onDone={home} />;
  return <Landing onOpen={open} onNew={() => setScreen({ name: 'new' })} />;
}
