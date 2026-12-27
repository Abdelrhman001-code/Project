import type {
  AnalyticsSegment,
  StudentAnalyticsData,
  StudentAnalyticsSourceRow,
  StudentInfoSourceRow,
} from "../types";

const MAX_DISPLAYED_CITIES = 10;
const OTHER_CITIES_LABEL = "Other cities";
const UNKNOWN_CITY_LABEL = "Unknown";
const DASH_DELIMITER_REGEX = /[-–—]/;

function toPercentage(count: number, total: number): number {
  if (total <= 0 || count <= 0) {
    return 0;
  }

  return Math.round((count / total) * 1000) / 10;
}

function normalizeToken(value: string | null | undefined): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function extractCityFromAddress(
  address: string | null | undefined,
): string {
  if (typeof address !== "string") {
    return UNKNOWN_CITY_LABEL;
  }

  const dashMatch = DASH_DELIMITER_REGEX.exec(address);
  const dashIndex = dashMatch?.index ?? -1;
  const commaIndex = address.indexOf(",");

  let splitIndex = -1;
  if (dashIndex >= 0 && commaIndex >= 0) {
    splitIndex = Math.min(dashIndex, commaIndex);
  } else if (dashIndex >= 0) {
    splitIndex = dashIndex;
  } else if (commaIndex >= 0) {
    splitIndex = commaIndex;
  }

  const candidate = splitIndex >= 0 ? address.slice(0, splitIndex) : address;

  const normalized = collapseWhitespace(candidate);
  return normalized.length > 0 ? normalized : UNKNOWN_CITY_LABEL;
}

function buildStatusBreakdown(
  students: ReadonlyArray<StudentAnalyticsSourceRow>,
  total: number,
): AnalyticsSegment[] {
  let activeCount = 0;
  let inactiveCount = 0;
  let otherCount = 0;

  for (const student of students) {
    const status = normalizeToken(student.status);
    if (status === "active") {
      activeCount += 1;
    } else if (status === "inactive") {
      inactiveCount += 1;
    } else {
      otherCount += 1;
    }
  }

  return [
    {
      label: "Active",
      count: activeCount,
      percentage: toPercentage(activeCount, total),
      description: "Students currently marked as active.",
    },
    {
      label: "Inactive",
      count: inactiveCount,
      percentage: toPercentage(inactiveCount, total),
      description: "Students currently marked as inactive.",
    },
    {
      label: "Other",
      count: otherCount,
      percentage: toPercentage(otherCount, total),
      description: "Students with a missing or unrecognized status.",
    },
  ];
}

function buildBalanceBreakdown(
  students: ReadonlyArray<StudentAnalyticsSourceRow>,
  total: number,
): AnalyticsSegment[] {
  let range0To200 = 0;
  let range200To500 = 0;
  let range500To1000 = 0;
  let range1000Plus = 0;
  let otherCount = 0;

  for (const student of students) {
    const { balance } = student;
    if (
      typeof balance !== "number" ||
      !Number.isFinite(balance) ||
      balance < 0
    ) {
      otherCount += 1;
    } else if (balance < 200) {
      range0To200 += 1;
    } else if (balance < 500) {
      range200To500 += 1;
    } else if (balance < 1000) {
      range500To1000 += 1;
    } else {
      range1000Plus += 1;
    }
  }

  return [
    {
      label: "0–200",
      count: range0To200,
      percentage: toPercentage(range0To200, total),
      description: "Students with a balance from 0 up to 200 (exclusive).",
    },
    {
      label: "200–500",
      count: range200To500,
      percentage: toPercentage(range200To500, total),
      description: "Students with a balance from 200 up to 500 (exclusive).",
    },
    {
      label: "500–1000",
      count: range500To1000,
      percentage: toPercentage(range500To1000, total),
      description: "Students with a balance from 500 up to 1000 (exclusive).",
    },
    {
      label: "1000+",
      count: range1000Plus,
      percentage: toPercentage(range1000Plus, total),
      description: "Students with a balance of 1000 or more.",
    },
    {
      label: "Other",
      count: otherCount,
      percentage: toPercentage(otherCount, total),
      description: "Students with a missing, negative, or non-finite balance.",
    },
  ];
}

function buildGenderBreakdown(
  students: ReadonlyArray<StudentAnalyticsSourceRow>,
  infoById: ReadonlyMap<number, StudentInfoSourceRow>,
  total: number,
): AnalyticsSegment[] {
  let maleCount = 0;
  let femaleCount = 0;
  let otherCount = 0;

  for (const student of students) {
    const info =
      student.info_student_id !== null
        ? infoById.get(student.info_student_id)
        : undefined;
    const gender = normalizeToken(info?.gender);

    if (gender === "male") {
      maleCount += 1;
    } else if (gender === "female") {
      femaleCount += 1;
    } else {
      otherCount += 1;
    }
  }

  return [
    {
      label: "Male",
      count: maleCount,
      percentage: toPercentage(maleCount, total),
      description: "Students recorded as male in student info.",
    },
    {
      label: "Female",
      count: femaleCount,
      percentage: toPercentage(femaleCount, total),
      description: "Students recorded as female in student info.",
    },
    {
      label: "Other",
      count: otherCount,
      percentage: toPercentage(otherCount, total),
      description: "Students with missing, unmatched, or other gender info.",
    },
  ];
}

function buildCityBreakdown(
  students: ReadonlyArray<StudentAnalyticsSourceRow>,
  infoById: ReadonlyMap<number, StudentInfoSourceRow>,
  total: number,
): AnalyticsSegment[] {
  const cityCounts = new Map<string, { label: string; count: number }>();

  for (const student of students) {
    const info =
      student.info_student_id !== null
        ? infoById.get(student.info_student_id)
        : undefined;
    const cityLabel = extractCityFromAddress(info?.address);
    const key = cityLabel.toLowerCase();

    const existing = cityCounts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      cityCounts.set(key, { label: cityLabel, count: 1 });
    }
  }

  const sorted = Array.from(cityCounts.values()).sort((a, b) => {
    if (b.count !== a.count) {
      return b.count - a.count;
    }
    return a.label.localeCompare(b.label, "en", { sensitivity: "base" }) ||
      a.label.localeCompare(b.label, "en");
  });

  const toCitySegment = (entry: {
    label: string;
    count: number;
  }): AnalyticsSegment => ({
    label: entry.label,
    count: entry.count,
    percentage: toPercentage(entry.count, total),
    description:
      entry.label.toLowerCase() === UNKNOWN_CITY_LABEL.toLowerCase()
        ? "Students with a missing or empty city in their address."
        : `Students whose address lists ${entry.label}.`,
  });

  if (sorted.length <= MAX_DISPLAYED_CITIES) {
    return sorted.map(toCitySegment);
  }

  const topCities = sorted.slice(0, MAX_DISPLAYED_CITIES).map(toCitySegment);
  const otherCitiesCount = sorted
    .slice(MAX_DISPLAYED_CITIES)
    .reduce((sum, entry) => sum + entry.count, 0);

  topCities.push({
    label: OTHER_CITIES_LABEL,
    count: otherCitiesCount,
    percentage: toPercentage(otherCitiesCount, total),
    description: "Students grouped from cities outside the top 10.",
  });

  return topCities;
}

export function aggregateStudentAnalytics(
  students: ReadonlyArray<StudentAnalyticsSourceRow>,
  studentInfos: ReadonlyArray<StudentInfoSourceRow>,
): StudentAnalyticsData {
  const totalStudents = students.length;
  const infoById = new Map<number, StudentInfoSourceRow>();

  for (const info of studentInfos) {
    infoById.set(info.info_id, info);
  }

  return {
    totalStudents,
    statusBreakdown: buildStatusBreakdown(students, totalStudents),
    balanceBreakdown: buildBalanceBreakdown(students, totalStudents),
    genderBreakdown: buildGenderBreakdown(students, infoById, totalStudents),
    cityBreakdown: buildCityBreakdown(students, infoById, totalStudents),
  };
}
