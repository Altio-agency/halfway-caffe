import common from './common';
import home from './home';
import shop from './shop';
import beans from './beans';
import content from './content';
import legal from './legal';

// Namespaces: `common` keys live at the root (t('nav.menu')), every other file is its own prefix (t('home.hero.line1')).
const dict = { ...common, home, shop, beans, content, legal };
export default dict;
