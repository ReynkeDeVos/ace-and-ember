import { createFileRoute } from '@tanstack/react-router'

import { Operator } from '#/components/operator'
import { Section, textLink, TextPage } from '#/components/text-page'
import { t } from '#/lib/language'

export const Route = createFileRoute('/privacy')({
  ssr: false,
  head: () => ({
    meta: [{ title: t('Privacy | Ace & Ember', 'Datenschutz | Ace & Ember') }],
  }),
  component: Privacy,
})

function Privacy() {
  return (
    <TextPage title={t('Privacy', 'Datenschutz')}>
      <Section title={t('In short', 'Kurz gesagt')}>
        <p>
          {t(
            'There is no account, no advertising and no tracking. Fonts, pictures and music come from this site, never from somebody else. Your games and records stay on your device. Only shared tables are kept on a server for a while.',
            'Es gibt kein Konto, keine Werbung und kein Tracking. Schriften, Bilder und Musik kommen von dieser Seite und nie von anderen Anbietern. Deine Spiele und Rekorde bleiben auf deinem Gerät. Nur gemeinsame Tische liegen eine Zeit lang auf einem Server.',
          )}
        </p>
      </Section>

      <Section title={t('Who is responsible', 'Wer verantwortlich ist')}>
        <Operator />
      </Section>

      <Section title={t('When you open the site', 'Wenn du die Seite öffnest')}>
        <p>
          {t(
            'The site is delivered by Cloudflare, Inc., 101 Townsend St, San Francisco, CA 94107, USA. Your browser sends your IP address, the time, the address of the page and details about your browser and device. Cloudflare needs them to deliver the site and to protect it from attacks.',
            'Die Seite wird von Cloudflare, Inc., 101 Townsend St, San Francisco, CA 94107, USA, ausgeliefert. Dein Browser überträgt dabei deine IP-Adresse, die Uhrzeit, die Adresse der Seite und Angaben zu Browser und Gerät. Cloudflare braucht sie, um die Seite auszuliefern und vor Angriffen zu schützen.',
          )}
        </p>
        <p>
          {t(
            'The legal basis is Art. 6(1)(f) GDPR: our legitimate interest in a site that is fast and safe. Cloudflare works for us under a data processing agreement. Data can also be processed in the USA and other countries. Cloudflare is certified under the EU-U.S. Data Privacy Framework, and the standard contractual clauses of the EU apply as well.',
            'Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO: unser berechtigtes Interesse an einer schnellen und sicheren Seite. Cloudflare arbeitet für uns auf Grundlage eines Vertrags zur Auftragsverarbeitung. Daten können auch in den USA und anderen Ländern verarbeitet werden. Cloudflare ist nach dem EU-U.S. Data Privacy Framework zertifiziert, außerdem gelten die Standardvertragsklauseln der EU.',
          )}{' '}
          <a href="https://www.cloudflare.com/privacypolicy/" className={textLink}>
            {t('Privacy policy of Cloudflare', 'Datenschutzerklärung von Cloudflare')}
          </a>
        </p>
        <p>
          {t(
            'So that nobody can guess the password of 52 Duels or use up all tables, it is counted how often your IP address tries a password or opens a table within a minute. We do not log the address, and nothing of it is kept beyond that minute.',
            'Damit niemand das Passwort von 52 Duels erraten oder alle Tische verbrauchen kann, wird gezählt, wie oft deine IP-Adresse innerhalb einer Minute ein Passwort probiert oder einen Tisch öffnet. Wir protokollieren die Adresse nicht, und nach dieser Minute bleibt nichts davon gespeichert.',
          )}
        </p>
        <p>
          {t(
            'We do not keep a list of visits. If something goes wrong on the server, a technical error message is kept for up to 7 days.',
            'Wir führen keine Liste der Besuche. Wenn auf dem Server etwas schiefgeht, bleibt eine technische Fehlermeldung bis zu 7 Tage gespeichert.',
          )}
        </p>
      </Section>

      <Section title={t('What stays on your device', 'Was auf deinem Gerät bleibt')}>
        <p>
          {t(
            'The storage of your browser holds your games, your records, the lessons you have finished, your settings, your table name and a random number that keeps your seat at a table.',
            'Im Speicher deines Browsers liegen deine Spiele, deine Rekorde, deine geschafften Lektionen, deine Einstellungen, dein Name am Tisch und eine Zufallszahl, die dir deinen Platz am Tisch freihält.',
          )}
        </p>
        <p>{t('There are up to four cookies:', 'Dazu kommen bis zu vier Cookies:')}</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            {t(
              'language: the language you chose, for 400 days',
              'language: die gewählte Sprache, 400 Tage',
            )}
          </li>
          <li>
            {t(
              'last-game: the game you played last, for one year',
              'last-game: das zuletzt gespielte Spiel, ein Jahr',
            )}
          </li>
          <li>
            {t(
              'vault: a copy of your records, finished lessons, name, settings and that random number, for 400 days. It brings them back when your browser has cleared its storage. The server sets it when something changes and reads it back for that, but does not store it.',
              'vault: eine Kopie deiner Rekorde, deiner geschafften Lektionen, deines Namens, deiner Einstellungen und der Zufallszahl, 400 Tage. Sie bringt alles zurück, wenn dein Browser seinen Speicher geleert hat. Der Server setzt sie, wenn sich etwas ändert, und liest sie dafür wieder aus, speichert sie aber nicht.',
            )}
          </li>
          <li>
            {t(
              'duels: only after you entered the password of 52 Duels. It keeps the game unlocked, for 400 days',
              'duels: nur wenn du das Passwort von 52 Duels eingegeben hast. Damit bleibt das Spiel freigeschaltet, 400 Tage',
            )}
          </li>
        </ul>
        <p>
          {t(
            'All of this is needed for what you use here, so no consent is asked for (Section 25(2) no. 2 TDDDG, Art. 6(1)(b) GDPR). You can delete it at any time in the settings of your browser. Your records are gone then.',
            'All das ist für das nötig, was du hier nutzt, deshalb wird keine Einwilligung abgefragt (§ 25 Abs. 2 Nr. 2 TDDDG, Art. 6 Abs. 1 lit. b DSGVO). Du kannst es jederzeit in den Einstellungen deines Browsers löschen. Deine Rekorde sind dann weg.',
          )}
        </p>
        <p>
          {t(
            'Until January 2027 a copy of these data was kept on the server instead. What is left of it deletes itself 400 days after it was last changed.',
            'Bis Januar 2027 lag eine Kopie dieser Daten stattdessen auf dem Server. Was davon noch da ist, löscht sich 400 Tage nach der letzten Änderung von selbst.',
          )}
        </p>
      </Section>

      <Section
        title={t('When you play at a shared table', 'Wenn du an einem gemeinsamen Tisch spielst')}
      >
        <p>
          {t(
            'The server keeps the name you chose, the random number of your seat, the cards and the state of the game. Everybody at the table sees your name and your moves. Any name will do, it does not have to be your real one.',
            'Der Server speichert den Namen, den du gewählt hast, die Zufallszahl deines Platzes, die Karten und den Stand des Spiels. Alle am Tisch sehen deinen Namen und deine Züge. Jeder Name ist recht, es muss nicht dein echter sein.',
          )}
        </p>
        <p>
          {t(
            'Without this nobody could play together (Art. 6(1)(b) GDPR). A table is normally deleted at the latest 14 days after it was last used.',
            'Ohne das könnte niemand zusammen spielen (Art. 6 Abs. 1 lit. b DSGVO). Ein Tisch wird in der Regel spätestens 14 Tage nach der letzten Nutzung gelöscht.',
          )}
        </p>
      </Section>

      <Section title={t('When you write to us', 'Wenn du uns schreibst')}>
        <p>
          {t(
            'We use your message and your email address only to answer you, and delete them when they are no longer needed (Art. 6(1)(f) GDPR).',
            'Wir nutzen deine Nachricht und deine E-Mail-Adresse nur, um dir zu antworten, und löschen sie, wenn sie nicht mehr gebraucht werden (Art. 6 Abs. 1 lit. f DSGVO).',
          )}
        </p>
      </Section>

      <Section title={t('Your rights', 'Deine Rechte')}>
        <p>
          {t(
            'You can ask which data about you are stored, and have them corrected, deleted, restricted or handed over to you (Art. 15 to 20 GDPR). You can complain to a data protection authority, for example the one where you live (Art. 77 GDPR).',
            'Du kannst erfahren, welche Daten über dich gespeichert sind, und sie berichtigen, löschen, einschränken oder dir herausgeben lassen (Art. 15 bis 20 DSGVO). Du kannst dich bei einer Datenschutzbehörde beschweren, zum Beispiel an deinem Wohnort (Art. 77 DSGVO).',
          )}
        </p>
        <p className="font-bold">
          {t(
            'You can object at any time to processing that rests on a legitimate interest, for reasons that arise from your situation (Art. 21 GDPR).',
            'Du kannst jederzeit aus Gründen, die sich aus deiner besonderen Situation ergeben, der Verarbeitung widersprechen, die auf einem berechtigten Interesse beruht (Art. 21 DSGVO).',
          )}
        </p>
        <p>
          {t(
            'You do not have to give us any data. Only a shared table needs a name. Nothing here is decided about you automatically.',
            'Du musst uns keine Daten geben. Nur ein gemeinsamer Tisch braucht einen Namen. Über dich wird hier nichts automatisch entschieden.',
          )}
        </p>
      </Section>

      <p className="mt-8 text-base">{t('January 2027', 'Stand: Januar 2027')}</p>
    </TextPage>
  )
}
