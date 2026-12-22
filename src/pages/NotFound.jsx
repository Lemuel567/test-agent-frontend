import { Link, useTitle } from '../lib/router.jsx';
import { Opening } from '../parts/Frame.jsx';

export function NotFound() {
  useTitle('Page not found');
  return (
    <Opening title="This page does not exist">
      <p>The address may have a typo, or the page was removed.</p>
      <div className="row"><Link className="button" to="/">Go to the start page</Link></div>
    </Opening>
  );
}
