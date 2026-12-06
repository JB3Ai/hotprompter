export type Draft = Record<string, string>;

export type FieldDef = {
  key: string;
  label: string;
  group: string;
  options: string[];
  explicit?: boolean;
  core?: boolean;
};
