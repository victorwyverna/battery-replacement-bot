import { AppRoot, Placeholder, Section } from '@telegram-apps/telegram-ui';

export function ReplacementTwoPage() {
  return <AppRoot platform="ios" className="replacement-two">
    <Section
      aria-label="Замена"
      header={<h2 className="replacement-two-heading">Замена</h2>}
    >
      <div className="replacement-two-empty" />
    </Section>
    <Section aria-label="Мои замены" header="Мои замены">
      <Placeholder
        className="replacement-two-placeholder"
        description="Здесь появятся ваши замены"
      />
    </Section>
  </AppRoot>;
}
