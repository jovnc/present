export type PropertyTypes = { number: number; positive: number; flag: boolean };

type Property = {
  [Type in keyof PropertyTypes]: {
    type: Type;
    default?: PropertyTypes[Type];
    by?: "name";
    isStyle?: true;
  };
}[keyof PropertyTypes];

export const PROPERTIES = {
  width: { type: "positive" },
  height: { type: "positive" },
  radius: { type: "positive" },
  size: { type: "positive", isStyle: true },
  solid: { type: "flag", default: false, isStyle: true },
  dashed: { type: "flag", default: false, isStyle: true },
  bold: { type: "flag", default: false, isStyle: true },
  italic: { type: "flag", default: false, isStyle: true },
  underline: { type: "flag", default: false, isStyle: true },
  bend: { type: "number", default: 0 },
  rotation: { type: "number", default: 0, by: "name" },
  layer: { type: "number", default: 0, by: "name" },
} as const satisfies Record<string, Property>;

type Properties = typeof PROPERTIES;

export type PropertyName = keyof Properties;

export type FlagName = NameWith<{ type: "flag" }>;

export type NumberName = Exclude<PropertyName, FlagName>;

export type StyleName = NameWith<{ isStyle: true }>;

export type Has<Name extends PropertyName> = {
  [Each in Name]: PropertyTypes[Properties[Each]["type"]];
};

type NameWith<Traits> = {
  [Name in PropertyName]: Properties[Name] extends Traits ? Name : never;
}[PropertyName];

export const PROPERTY_NAMES = Object.keys(PROPERTIES).filter(isProperty);

export const STYLE_NAMES = PROPERTY_NAMES.filter(isStyle);

export function isProperty(name: string): name is PropertyName {
  return Object.hasOwn(PROPERTIES, name);
}

function isStyle(name: PropertyName): name is StyleName {
  return "isStyle" in PROPERTIES[name];
}
