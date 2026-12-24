import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { ERROR_CODES } from '@poe2-twitch/shared';
import { PobError } from './errors.js';
import type { PobRootXml } from './xml-types.js';

const REPEATED_TAGS = new Set([
  'Item',
  'ItemSet',
  'Slot',
  'Socket',
  'SocketIdURL',
  'VariantOverride',
  'Gem',
  'Skill',
  'SkillSet',
  'Spec',
  'PlayerStat',
  'ModRange',
  'RuneSlot',
]);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: false,
  isArray: (name) => REPEATED_TAGS.has(name),
});

/** Validates and parses PoB2 XML into a plain object tree. Throws `PobError(INVALID_POB_CODE)` on malformed XML. */
export function parsePobXml(xml: string): PobRootXml {
  const validation = XMLValidator.validate(xml);
  if (validation !== true) {
    const detail = validation?.err?.msg ? `: ${validation.err.msg}` : '';
    throw new PobError(ERROR_CODES.INVALID_POB_CODE, `PoB XML is malformed${detail}`);
  }
  const doc = parser.parse(xml) as { PathOfBuilding2?: PobRootXml };
  if (!doc.PathOfBuilding2) {
    throw new PobError(ERROR_CODES.INVALID_POB_CODE, 'Missing <PathOfBuilding2> root element.');
  }
  return doc.PathOfBuilding2;
}
