import {
  Alert,
  Button,
  Chip,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { maxPairs, useReplacement } from '../../features/replace-battery';
import { BatteryPageLayout } from '../../shared/ui/battery-page-layout';
import './layout.css';

export function ReplacementPage() {
  const {
    pairs,
    battery,
    bike,
    error,
    bikeFormatError,
    changeBike,
    addPair,
    removePair,
    finish,
    scanning,
    video,
    reader,
    startScan,
    stopScan,
  } = useReplacement();
  return (
    <BatteryPageLayout
      footer={
        <Stack spacing={1}>
          {error?.source === 'finish' && (
            <Alert severity="error">{error.message}</Alert>
          )}
          <Button
            type="button"
            variant="contained"
            disableElevation
            disabled={!pairs.length}
            onClick={finish}
          >
            Завершить замену
          </Button>
        </Stack>
      }
    >
      <Paper
        component="section"
        aria-labelledby="replacement-mui-title"
        className="battery-page-panel battery-page-form"
        elevation={0}
      >
        <Typography id="replacement-mui-title" component="h1" variant="h6">
          Замена батарей
        </Typography>
        <Typography variant="body2" className="battery-page-hint">
          Укажите номер байка курьера, отсканируйте QR-код батареи, которую
          выдали, а затем добавьте пару
        </Typography>

        <Stack component="form" spacing={2} useFlexGap onSubmit={addPair}>
          <TextField
            id="bike"
            label="Номер байка"
            placeholder="Например, YX341T"
            value={bike}
            onChange={(event) => changeBike(event.target.value)}
            error={bikeFormatError}
            slotProps={{
              htmlInput: { maxLength: 6 },
              inputLabel: { shrink: true },
            }}
            size="small"
          />
          <TextField
            id="battery"
            label="Номер батареи"
            placeholder="Отсканируйте QR-код на батарее"
            value={battery}
            disabled
            slotProps={{ inputLabel: { shrink: true } }}
            size="small"
          />

          <div
            ref={reader}
            className={scanning ? 'reader visible' : 'reader'}
            hidden={!scanning}
          >
            <video ref={video} className="qr-video" muted playsInline />
          </div>

          <div className="actions">
            <Button
              type="button"
              variant="outlined"
              onClick={() => (scanning ? void stopScan() : void startScan())}
            >
              {scanning ? 'Остановить' : 'Сканировать'}
            </Button>
            <Button
              type="submit"
              variant="contained"
              disableElevation
              disabled={!battery.trim() || pairs.length >= maxPairs}
            >
              Добавить пару
            </Button>
          </div>
          {error?.source === 'form' && (
            <Alert severity="error">{error.message}</Alert>
          )}
        </Stack>
      </Paper>

      <Paper
        component="section"
        aria-labelledby="replacement-mui-list"
        className="battery-page-panel replacement-mui-list"
        elevation={0}
      >
        <Stack className="replacement-list-title" direction="row">
          <Typography id="replacement-mui-list" component="h2" variant="h6">
            Список замен
          </Typography>
          <Chip size="small" label={`${pairs.length} / ${maxPairs}`} />
        </Stack>
        <Typography variant="body2" className="battery-page-hint">
          Проверьте добавленные пары перед отправкой
        </Typography>
        {pairs.length ? (
          <List disablePadding>
            {pairs.map((pair, index) => (
              <ListItem
                key={`${index}-${pair.battery}`}
                disableGutters
                divider={index < pairs.length - 1}
                secondaryAction={
                  <IconButton
                    type="button"
                    aria-label={`Удалить пару ${index + 1}`}
                    title="Удалить"
                    onClick={() => removePair(index)}
                  >
                    <span
                      aria-hidden="true"
                      className="app-icon app-icon-bin"
                    />
                  </IconButton>
                }
              >
                <ListItemText primary={pair.bike} secondary={pair.battery} />
              </ListItem>
            ))}
          </List>
        ) : (
          <Typography variant="body2" className="empty">
            Добавленные пары появятся здесь
          </Typography>
        )}
      </Paper>
    </BatteryPageLayout>
  );
}
