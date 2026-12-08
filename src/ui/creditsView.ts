import { CREDIT_FONT, CREDIT_LIBRARIES, CREDIT_SONGS, TEAM_MEMBERS, TEAM_NAME } from '../core/credits';
import { createButton, createPanel, createTag, createText, createTitle } from './components';
import './creditsView.css';

function creditsPanel(label: string, description: string, ...children: HTMLElement[]) {
  const heading = document.createElement('h2');
  heading.className = 'kf-text kf-credits__section-heading';
  heading.textContent = description;
  const panel = createPanel(createTag(label), heading, ...children);
  panel.classList.add('kf-credits__panel');
  return panel;
}

export function createCreditsView(onBack: () => void) {
  const backButton = createButton('<< SETTINGS', { variant: 'secondary', onClick: onBack });
  const header = document.createElement('header');
  header.className = 'kf-credits__header';
  header.append(createTag('ABOUT'), createTitle('CREDITS', 'plain'), backButton);

  const members = TEAM_MEMBERS.map(({ name, studentId }) => {
    const member = document.createElement('div');
    member.className = 'kf-credits__member';
    member.append(createText(name), createText(studentId));
    return member;
  });
  const team = creditsPanel('TEAM', 'Team members', createText(TEAM_NAME), ...members);

  const libraries = creditsPanel('LIBRARIES', 'Libraries used',
    ...CREDIT_LIBRARIES.map(({ name, version, license }) => createText(`${name} ${version} · ${license}`)),
    createText(`${CREDIT_FONT.name} · ${CREDIT_FONT.license}`),
  );

  const songs = document.createElement('ul');
  songs.className = 'kf-credits__songs';
  songs.tabIndex = 0;
  songs.setAttribute('aria-label', 'Built-in song credits');
  for (const { title, composer, compositionSource, status, midiCredit } of CREDIT_SONGS) {
    const entry = document.createElement('li');
    entry.append(createText(title), createText(`${composer} ${compositionSource}`, 'caption'),
      createText(`${status} · ${midiCredit}`, 'caption'));
    songs.append(entry);
  }
  const songPanel = creditsPanel('SONGS', 'Sample song sources and licenses', songs);

  const panels = document.createElement('div');
  panels.className = 'kf-credits__panels';
  panels.append(team, libraries, songPanel);
  const element = document.createElement('section');
  element.className = 'kf-credits kf-stars';
  element.append(header, panels);
  return { element, backButton };
}
