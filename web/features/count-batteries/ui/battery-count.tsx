import { useState, type FormEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useSession } from '../../../entities/session';
import { sendTelegramData } from '../../../shared/lib/telegram';
import { BatteryPageLayout } from '../../../shared/ui/battery-page-layout';

const labels = ['Новые рабочие', 'Старые рабочие', 'Новые брак', 'Старые брак'];

export function BatteryCount() {
  const { counts, setCounts } = useSession();
  const [error, setError] = useState('');

  function finishCount(event: FormEvent) {
    event.preventDefault();
    const values = counts.map((value) => Number(value));
    const data = JSON.stringify({
      type: 'count-summary',
      newWorking: values[0],
      oldWorking: values[1],
      newDefective: values[2],
      oldDefective: values[3],
    });
    setError(sendTelegramData(data) ?? '');
  }

  return (
    <BatteryPageLayout
      footer={
        <Stack spacing={1}>
          {error && <Alert severity="error">{error}</Alert>}
          <Button
            type="submit"
            form="battery-count-form"
            variant="contained"
            disableElevation
            disabled={!counts.every((count) => count.trim() !== '')}
          >
            Завершить подсчет
          </Button>
        </Stack>
      }
    >
      <Paper
        component="section"
        aria-labelledby="battery-count-title"
        className="battery-page-panel battery-page-form"
        elevation={0}
      >
        <Typography id="battery-count-title" component="h1" variant="h6">
          Подсчет батарей
        </Typography>
        <Typography variant="body2" className="battery-page-hint">
          Укажите количество рабочих и бракованных батарей
        </Typography>
        <Box
          id="battery-count-form"
          component="form"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 2,
          }}
          onSubmit={finishCount}
        >
          {labels.map((label, index) => (
            <TextField
              key={label}
              id={`count-${index}`}
              label={label}
              type="number"
              value={counts[index]}
              onChange={(event) =>
                setCounts((current) =>
                  current.map((value, i) =>
                    i === index ? event.target.value : value,
                  ),
                )
              }
              placeholder="0"
              size="small"
              slotProps={{
                htmlInput: {
                  min: 0,
                  step: 1,
                  inputMode: 'numeric',
                  required: true,
                },
                inputLabel: { shrink: true },
              }}
            />
          ))}
        </Box>
      </Paper>
    </BatteryPageLayout>
  );
}
