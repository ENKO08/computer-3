import { Component, type ReactNode } from 'react';
import { clearAll } from '../lib/storage';
import { Button } from './ui';

/** Last resort: if saved data or a bug breaks the page, offer a clean start. */
export class Recover extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <h1 className="text-3xl">This page stopped working</h1>
        <p className="mt-2 mb-6 text-mute">Try again first. If it stops again, clear the saved progress. That removes your past scores and any paper in progress.</p>
        <div className="flex flex-wrap gap-2">
          <Button kind="main" onClick={() => this.setState({ broken: false })}>Try again</Button>
          <Button onClick={() => { clearAll(); this.setState({ broken: false }); }}>Clear saved progress</Button>
        </div>
      </main>
    );
  }
}
