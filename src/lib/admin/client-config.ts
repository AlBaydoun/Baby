import type { FieldConfig, ResourceConfig } from './resources'

/**
 * A serialisable slice of a resource definition.
 *
 * `ResourceConfig` contains `publicPath`, a function — passing the whole object
 * from a server component to a client one would fail serialisation. This picks
 * the plain-data fields the form actually needs.
 */
export type ClientResourceConfig = {
  name: string
  label: string
  labelPlural: string
  titleField: string
  titleIsLocalized: boolean
  fields: FieldConfig[]
  disableDelete: boolean
}

export function toClientConfig(config: ResourceConfig): ClientResourceConfig {
  return {
    name: config.name,
    label: config.label,
    labelPlural: config.labelPlural,
    titleField: config.titleField,
    titleIsLocalized: config.titleIsLocalized ?? false,
    fields: config.fields,
    disableDelete: config.disableDelete ?? false,
  }
}
