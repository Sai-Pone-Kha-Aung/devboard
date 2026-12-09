import type { Metadata } from 'next';
import type { ReactElement } from 'react';
import { DevBoardStudio } from '../_components/devboard-studio';

export const metadata: Metadata = {
  title: 'Studio — DevBoard',
  description:
    'Interactive HTML & Markdown presentation canvas with live pen annotations.',
};

export default function StudioPage(): ReactElement {
  return <DevBoardStudio />;
}
