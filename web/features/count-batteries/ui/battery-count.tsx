import React, { useState } from 'react';
import { useSession } from '../../../entities/session';
import { sendTelegramData } from '../../../shared/lib/telegram';
import {
  Button,
  Input,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '../../../shared/ui';

export function BatteryCount() {
  const { counts, setCounts } = useSession();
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
    <Card className="entry-card">
      <CardHeader>
        <CardTitle>Подсчет батарей</CardTitle>
        <CardDescription>
          Укажите кол-во рабочих и бракованных батарей
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="entry-form" onSubmit={finishCount}>
          <div className="count-fields">
            {[
              'Новые рабочие',
              'Старые рабочие',
              'Новые брак',
              'Старые брак',
            ].map((label, index) => (
              <div className="field" key={label}>
                <label htmlFor={`count-${index}`}>{label}</label>
                <Input
                  id={`count-${index}`}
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
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <Button
            className="finish"
            type="submit"
            disabled={!counts.every((count) => count.trim() !== '')}
          >
            Завершить подсчет
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
