import React, { useRef, useState } from 'react';
import { useSession } from '../../../entities/session';
import { sendTelegramData } from '../../../shared/lib/telegram';
import {
  AppRoot,
  Button,
  Input,
  List,
  Section,
} from '@telegram-apps/telegram-ui';

export function BatteryCount() {
  const { counts, setCounts } = useSession();
  const fieldsRoot = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  function finishCount(event: React.FormEvent) {
    event.preventDefault();
    const values = counts.map((value) => Number(value));
    const data = JSON.stringify({
      type: 'count-summary',
      newWorking: values[0],
      oldWorking: values[1],
      newDefective: values[2],
      oldDefective: values[3],
    });
    const error = sendTelegramData(data);
    if (error) setError(error);
  }
  return (
    <List className="count-list">
      <form onSubmit={finishCount}>
        <Section
          header="Подсчет батарей"
          footer="Укажите колличество рабочих и бракованных батарей"
        >
          <div className="count-form">
            <AppRoot
              platform="base"
              appearance="light"
              portalContainer={fieldsRoot}
              className="count-fields"
            >
              {[
                'Новые рабочие',
                'Старые рабочие',
                'Новые брак',
                'Старые брак',
              ].map((label, index) => (
                <div className="count-field" key={label}>
                  <Input
                    id={`count-${index}`}
                    header={label}
                    aria-label={label}
                    type="number"
                    min="0"
                    step="1"
                    required
                    inputMode="numeric"
                    value={counts[index]}
                    onChange={(event) =>
                      setCounts((current) =>
                        current.map((value, i) =>
                          i === index ? event.target.value : value,
                        ),
                      )
                    }
                    placeholder="0"
                  />
                </div>
              ))}
            </AppRoot>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
          </div>
        </Section>
        <Button
          className="finish"
          mode="filled"
          size="m"
          stretched
          type="submit"
          disabled={!counts.every((count) => count.trim() !== '')}
        >
          Завершить подсчет
        </Button>
      </form>
    </List>
  );
}
