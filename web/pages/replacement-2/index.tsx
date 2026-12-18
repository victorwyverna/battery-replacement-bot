import { AppRoot, Button, Input, Placeholder, Section } from '@telegram-apps/telegram-ui';

export function ReplacementTwoPage() {
  return <AppRoot platform="ios" className="replacement-two">
    <Section
      aria-label="Замена"
      header={<h2 className="replacement-two-heading">Замена</h2>}
    >
      <div className="replacement-two-form">
        <div className="replacement-two-field">
          <label htmlFor="replacement-two-bike">Номер байка</label>
          <Input
            className="replacement-two-input"
            id="replacement-two-bike"
            name="bike"
            placeholder="Например, YX341T"
            maxLength={6}
            autoComplete="off"
          />
        </div>
        <div className="replacement-two-field">
          <label htmlFor="replacement-two-battery">Номер батареи</label>
          <Input
            className="replacement-two-input"
            id="replacement-two-battery"
            name="battery"
            placeholder="Номер батареи"
            maxLength={128}
            autoComplete="off"
          />
        </div>
        <div className="replacement-two-actions">
          <Button type="button" mode="bezeled" size="m" stretched>Сканировать</Button>
          <Button type="button" size="m" stretched>Добавить пару</Button>
        </div>
      </div>
    </Section>
    <Section aria-label="Мои замены" header="Мои замены">
      <Placeholder
        className="replacement-two-placeholder"
        description="Здесь появятся ваши замены"
      />
    </Section>
  </AppRoot>;
}
