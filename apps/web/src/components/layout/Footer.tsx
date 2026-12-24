import { waLink } from '@/lib/whatsapp';
import { getT, type Locale } from '@/i18n';
import { LocLink } from '../LocLink';
import { Icon, Mark, Star8 } from '../Icon';
import { NewsletterForm } from './NewsletterForm';
import { FooterInfo } from './FooterInfo';
import { brand } from '@/data/config';

export function Footer({ locale }: { locale: Locale }) {
  const t = getT(locale);
  const cols = [
    { h: t('footer.visit'), links: [
      { href: '/visit', l: t('footer.contact') }, { href: '/book', l: t('nav.book') }, { href: '/menu', l: t('nav.menu') }, { href: '/lunch', l: t('nav.lunch') }] },
    { h: t('footer.explore'), links: [
      { href: '/story', l: t('footer.ourStory') }, { href: '/beans', l: t('nav.beans') }, { href: '/club', l: t('footer.club') }, { href: '/cuppings', l: t('footer.cuppings') }, { href: '/gift-cards', l: t('footer.giftCards') }, { href: '/journal', l: t('footer.journal') }] },
    { h: t('footer.company'), links: [
      { href: '/story', l: t('footer.ourStory') }, { href: '/faq', l: t('footer.faq') }, { href: '/visit#jobs', l: t('footer.jobs') }, { href: '/journal', l: t('footer.press') }, { href: '/visit#wholesale', l: t('footer.wholesale') }] },
    { h: t('footer.legal'), links: [
      { href: '/legal/privacy', l: t('footer.privacy') }, { href: '/legal/terms', l: t('footer.terms') }, { href: '/legal/sale', l: t('footer.sale') }, { href: '/legal/cookies', l: t('footer.cookies') }, { href: '/legal/allergens', l: t('footer.allergens') }, { href: '/legal/accessibility', l: t('footer.a11y') }, { href: '/legal/notice', l: t('footer.legalNotice') }, { href: '/legal/choices', l: t('footer.choices') }] },
  ];
  return (
    <footer className="ftr" aria-label={t('footer.label')}>
      <div className="ftr__wrap">
        <div className="container">
          <div className="ftr__grid">
            <div className="ftr__brand">
              <LocLink href="/" className="logo"><Mark />{brand.name}</LocLink>
              <p>{t('footer.blurb')}</p>
              <NewsletterForm />
              <p className="ftr__note">{t('footer.newsletterNote')}</p>
              <div className="ftr__social">
                <a href="https://instagram.com" aria-label="Instagram" rel="noopener noreferrer"><Icon name="instagram" /></a>
                <a href="https://facebook.com" aria-label="Facebook" rel="noopener noreferrer"><Icon name="facebook" /></a>
                <a href="https://tiktok.com" aria-label="TikTok" rel="noopener noreferrer"><Icon name="tiktok" /></a>
                <a href={waLink(brand.whatsapp)} aria-label="WhatsApp" rel="noopener noreferrer"><Icon name="whatsapp" /></a>
              </div>
            </div>
            {cols.map((c) => (
              <div key={c.h}>
                <h2 className="ftr__h">{c.h}</h2>
                <ul>{c.links.map((l) => (<li key={l.href + l.l}><LocLink href={l.href}>{l.l}</LocLink></li>))}</ul>
                {c.h === t('footer.visit') && (
                  <>
                    <div className="ftr__chip"><i className="dot dot--pulse" />{t('utility.open')}</div>
                    <FooterInfo />
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="ftr__word" aria-hidden="true">halfway</div>
        <Star8 className="ftr__star" />
        <div className="container">
          <div className="ftr__bar">
            <div><span>{t('footer.rights')}</span></div>
            <div>
              <span className="pillnote">{t('footer.payPickup')}</span>
              <span className="pillnote">{t('footer.payCod')}</span>
              <a href="#top">{t('ui.backTop')} ↑</a>
            </div>
          </div>
          <p className="ftr__credit">
            {t('footer.demoCredit')}{' '}
            <a href="https://altioagency.com" target="_blank" rel="noopener">
              Altio
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
