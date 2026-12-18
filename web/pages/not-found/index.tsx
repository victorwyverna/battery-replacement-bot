import { Link } from 'react-router';
export function NotFoundPage() {
  return (
    <section>
      <h1>Страница не найдена</h1>
      <Link to="/replacement">Вернуться к замене</Link>
    </section>
  );
}
