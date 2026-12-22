/**
 * Polaris web components treat a present boolean attribute as true, even when
 * React serializes the value as the string "false". Omit the attribute when
 * the flag is off so idle buttons keep their labels.
 */
export function polarisFlag(value: boolean): true | undefined {
  return value ? true : undefined;
}
