import { buildDowntown } from '../downtown-build.mjs';
import { name } from './pilot.mjs';

// Explicit rebuild of the historical W12 stage. The launcher follows downtown-build.
buildDowntown(name);
