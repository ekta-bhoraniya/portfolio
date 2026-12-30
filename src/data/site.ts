// Site-wide content: menu and social links.
import linkedin from '@phosphor-icons/core/assets/regular/linkedin-logo.svg?raw';
import x from '@phosphor-icons/core/assets/regular/x-logo.svg?raw';
import dribbble from '@phosphor-icons/core/assets/regular/dribbble-logo.svg?raw';
import github from '@phosphor-icons/core/assets/regular/github-logo.svg?raw';
import envelope from '@phosphor-icons/core/assets/regular/envelope-simple.svg?raw';

export const nav = [
  { label: 'Work', href: '/#work' },
  { label: 'Play', href: '/#play' },
  { label: 'About', href: '/#about' },
  { label: 'Contact', href: '/#contact' },
];

export const socials = [
  { name: 'LinkedIn', href: '#', icon: linkedin },
  { name: 'X', href: '#', icon: x },
  { name: 'Dribbble', href: '#', icon: dribbble },
  { name: 'GitHub', href: 'https://github.com/ekta-bhoraniya', icon: github },
  { name: 'Email', href: '#', icon: envelope },
];
