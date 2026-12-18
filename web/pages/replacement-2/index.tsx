import { AppRoot, Button, Placeholder, Section } from '@telegram-apps/telegram-ui';

export function ReplacementTwoPage() {
  return <AppRoot platform="ios" className="replacement-two">
    <Section
      aria-label="Замена"
      header={<h2 className="replacement-two-heading">Замена</h2>}
    >
      <div className="replacement-two-form">
        <fieldset className="replacement-two-field">
          <legend><label htmlFor="replacement-two-bike">Номер байка</label></legend>
          <input
            id="replacement-two-bike"
            name="bike"
            placeholder="Например, YX341T"
            maxLength={6}
            autoComplete="off"
          />
        </fieldset>
        <fieldset className="replacement-two-field">
          <legend><label htmlFor="replacement-two-battery">Номер батареи</label></legend>
          <input
            id="replacement-two-battery"
            name="battery"
            placeholder="Номер батареи"
            maxLength={128}
            autoComplete="off"
          />
        </fieldset>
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
