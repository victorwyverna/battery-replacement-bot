import {
  Alert,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { BatteryPageLayout } from '../../../shared/ui/battery-page-layout';
import { useBikeRecording } from '../model/use-bike-recording';

export function BikeRecording() {
  const {
    scanner: {
      state,
      cameraOpen,
      video,
      photo,
      reader,
      startScan,
      stopScan,
      takePhoto,
    },
    scanning,
    recordedBikes,
    bikeDraft,
    error,
    bikeFormatError,
    finishError,
    changeBikeDraft,
    addBike,
    removeBike,
    finish,
  } = useBikeRecording();
  const processing = state === 'processing';

  return (
    <BatteryPageLayout
      footer={
        <Stack spacing={1}>
          {finishError && <Alert severity="error">{finishError}</Alert>}
          <Button
            type="button"
            variant="contained"
            disableElevation
            disabled={!recordedBikes.length || scanning}
            onClick={finish}
          >
            Завершить запись
          </Button>
        </Stack>
      }
    >
      <Paper
        component="section"
        aria-labelledby="bike-recording-title"
        className="battery-page-panel battery-page-form"
        elevation={0}
      >
        <Typography id="bike-recording-title" component="h1" variant="h6">
          Запись байков
        </Typography>
        <Typography variant="body2" className="battery-page-hint">
          Введите или отсканируйте номер байка
        </Typography>
        <Stack
          component="form"
          spacing={2}
          useFlexGap
          onSubmit={(event) => {
            event.preventDefault();
            addBike();
          }}
        >
          <TextField
            id="recorded-bike"
            label="Номер байка"
            placeholder="Например, YX123T"
            value={bikeDraft}
            onChange={(event) => changeBikeDraft(event.target.value)}
            disabled={scanning}
            error={bikeFormatError}
            slotProps={{
              htmlInput: {
                maxLength: 6,
                autoCapitalize: 'characters',
                spellCheck: false,
              },
              inputLabel: { shrink: true },
            }}
            size="small"
          />
          <div
            ref={reader}
            className={scanning ? 'reader visible' : 'reader'}
            hidden={!scanning}
          >
            <video
              ref={video}
              className="qr-video"
              aria-label="Камера для номера байка"
              style={{
                objectFit: 'contain',
                display: cameraOpen ? 'block' : 'none',
              }}
              muted
              playsInline
            />
            <canvas
              ref={photo}
              className="qr-video"
              aria-hidden="true"
              style={{
                objectFit: 'contain',
                display: processing ? 'block' : 'none',
              }}
            />
            {processing && (
              <Stack
                role="status"
                spacing={1.5}
                sx={{
                  position: 'absolute',
                  inset: 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor: 'rgba(0, 0, 0, 0.62)',
                  color: '#fff',
                }}
              >
                <CircularProgress
                  color="inherit"
                  size={28}
                  aria-hidden="true"
                />
                <Typography variant="body2">Распознаём номер…</Typography>
              </Stack>
            )}
          </div>
          {processing ? (
            <Button type="button" variant="outlined" onClick={stopScan}>
              Отменить распознавание
            </Button>
          ) : (
            <div className="actions">
              <Button
                type="button"
                variant="outlined"
                onClick={() => (cameraOpen ? stopScan() : void startScan())}
              >
                {cameraOpen ? 'Остановить' : 'Сканировать'}
              </Button>
              {cameraOpen ? (
                <Button
                  type="button"
                  variant="contained"
                  disableElevation
                  disabled={state !== 'preview'}
                  onClick={() => void takePhoto()}
                >
                  Сделать снимок
                </Button>
              ) : (
                <Button
                  type="submit"
                  variant="contained"
                  disableElevation
                  disabled={!bikeDraft.trim() || scanning}
                >
                  Добавить байк
                </Button>
              )}
            </div>
          )}
          {state === 'opening' && (
            <Typography role="status" variant="body2">
              Открываем камеру…
            </Typography>
          )}
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </Paper>

      <Paper
        component="section"
        aria-labelledby="bike-list-title"
        className="battery-page-panel"
        elevation={0}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Typography id="bike-list-title" component="h2" variant="h6">
            Список байков
          </Typography>
          <Chip
            size="small"
            label={recordedBikes.length}
            aria-label={`Байков в списке: ${recordedBikes.length}`}
          />
        </Stack>
        <Typography variant="body2" className="battery-page-hint">
          Проверьте добавленные номера перед отправкой
        </Typography>
        {!recordedBikes.length && (
          <Typography variant="body2" className="empty">
            Добавленные байки появятся тут
          </Typography>
        )}
        <List disablePadding>
          {recordedBikes.map((number, index) => (
            <ListItem
              key={`${index}-${number}`}
              disableGutters
              divider={index < recordedBikes.length - 1}
              secondaryAction={
                <IconButton
                  type="button"
                  aria-label={`Удалить байк ${number}`}
                  title="Удалить"
                  onClick={() => removeBike(index)}
                >
                  <span aria-hidden="true" className="app-icon app-icon-bin" />
                </IconButton>
              }
            >
              <ListItemText primary={number} />
            </ListItem>
          ))}
        </List>
      </Paper>
    </BatteryPageLayout>
  );
}
