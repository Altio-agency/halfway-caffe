// "/" has no content: pick the visitor's language on the client and go there. No-JS visitors get a link.
export default function RootRedirect() {
  const script = `
    (function () {
      var saved; try { saved = localStorage.getItem('halfway.locale'); } catch (e) {}
      var nav = (navigator.language || 'en').slice(0, 2);
      var l = saved || (['en','fr','ar'].indexOf(nav) > -1 ? nav : 'en');
      location.replace('/' + l + '/');
    })();`;
  return (
    <>
      <meta httpEquiv="refresh" content="2; url=/en/" />
      <script dangerouslySetInnerHTML={{ __html: script }} />
      <p style={{ padding: 40 }}>
        halfway · <a href="/en/">English</a> · <a href="/fr/">Français</a> · <a href="/ar/">العربية</a>
      </p>
    </>
  );
}
