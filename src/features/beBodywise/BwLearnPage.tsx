import { useState } from 'react';
import { BW_MYTHS } from '@/data/beBodywise';
import { Button, Card, Chip, Notice } from '@/ui';

export function BwLearnPage() {
  const [guesses, setGuesses] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-4">
      <div>
        <Chip tone="green" className="mb-2">
          Learn
        </Chip>
        <h1 className="text-3xl font-extrabold m-0">Myth or fact?</h1>
        <p className="text-sm text-[var(--ink-muted)] m-0">
          Quick, evidence-grounded clarifications so you don’t stack products or quit too early.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {BW_MYTHS.map((m) => {
          const guess = guesses[m.id];
          return (
            <Card key={m.id} className="space-y-3 flex flex-col justify-between">
              <div>
                <Chip className="mb-2">{m.track === 'skin' ? 'Skin' : 'Hair'}</Chip>
                <h2 className="text-lg font-extrabold m-0">{m.statement}</h2>
              </div>

              {guess === undefined ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setGuesses((g) => ({ ...g, [m.id]: false }))}
                  >
                    Myth
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setGuesses((g) => ({ ...g, [m.id]: true }))}
                  >
                    Fact
                  </Button>
                </div>
              ) : (
                <Notice tone={guess === m.isFact ? 'sky' : 'warn'}>
                  <strong>{m.isFact ? 'Fact.' : 'Myth.'}</strong> {m.explanation}
                </Notice>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
