import { UNIT_TABLES, type UnitTable } from "@/engines/convert/units";

/** Tool id → unit table. */
export const UNIT_TOOLS: Record<string, UnitTable> = {
  "converters.weight": UNIT_TABLES.weight,
  "converters.temperature": UNIT_TABLES.temperature,
  "converters.area": UNIT_TABLES.area,
  "converters.volume": UNIT_TABLES.volume,
  "converters.data-storage": UNIT_TABLES.data,
  "converters.speed": UNIT_TABLES.speed,
  "converters.time": UNIT_TABLES.time,
  "converters.pressure": UNIT_TABLES.pressure,
  "converters.energy": UNIT_TABLES.energy,
  "converters.power": UNIT_TABLES.power,
  "converters.angle": UNIT_TABLES.angle,
  "converters.frequency": UNIT_TABLES.frequency,
  "converters.fuel-economy": UNIT_TABLES.fuel,
  "converters.force": UNIT_TABLES.force,
  "converters.density": UNIT_TABLES.density,
  "converters.torque": UNIT_TABLES.torque,
  "converters.acceleration": UNIT_TABLES.acceleration,
  "converters.flow-rate": UNIT_TABLES.flow,
  "converters.data-transfer-rate": UNIT_TABLES.rate,
  "converters.lakh-crore": UNIT_TABLES.numberScale,
  "converters.typography": UNIT_TABLES.typography,
  "converters.gold-weight": UNIT_TABLES.preciousMetals,
};
