import { XMLValidator } from 'fast-xml-parser';

export function isValidXml(xml: string): boolean {
  return XMLValidator.validate(xml) === true;
}
