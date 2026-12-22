import { AppIconId } from '../../types/bolt';
import { BoltRunner } from './BoltRunner';
import { PikaRunner } from './PikaRunner';
import { WizardRunner } from './WizardRunner';
import { FrostRunner } from './FrostRunner';
import { NeonRunner } from './NeonRunner';

export { BoltRunner, PikaRunner, WizardRunner, FrostRunner, NeonRunner };

export function RunnerSprite({ iconId }: { iconId: AppIconId }) {
  switch (iconId) {
    case 1:
      return <PikaRunner />;
    case 2:
      return <WizardRunner />;
    case 3:
      return <FrostRunner />;
    case 4:
      return <NeonRunner />;
    default:
      return <BoltRunner />;
  }
}
