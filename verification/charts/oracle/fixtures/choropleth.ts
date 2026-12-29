// World countries GeoJSON converted once from world-countries-110m.json (same TopoJSON source as showcase/lib/demo-data.ts).
import type { FeatureCollection, Geometry } from 'geojson'

import { feature } from 'topojson-client'

import worldTopologyRaw from './world-countries-110m.json'

export interface CountryProperties {
	readonly name: string
	readonly [key: string]: string | number | boolean | null | undefined
}

const topoRaw = worldTopologyRaw as unknown as {
	objects: Record<string, unknown>
}
const countriesObj = topoRaw.objects['countries']

export const WORLD_COUNTRIES = (
	feature as (topology: unknown, object: unknown) => unknown
)(topoRaw, countriesObj) as unknown as FeatureCollection<
	Geometry,
	CountryProperties
>

export const CHOROPLETH_VALUES: Readonly<Record<string, number>> = {
	Australia: 145,
	Brazil: 80,
	Canada: 130,
	China: 240,
	France: 120,
	Germany: 165,
	India: 200,
	Japan: 155,
	Russia: 95,
	'United Kingdom': 140,
	'United States of America': 260,
}

export const CHOROPLETH_VALUES_UPDATED: Readonly<Record<string, number>> = {
	Australia: 90,
	Brazil: 210,
	Canada: 185,
	China: 110,
	France: 230,
	Germany: 85,
	India: 125,
	Japan: 195,
	Russia: 175,
	'United Kingdom': 190,
	'United States of America': 140,
}
