import { describe, expect, it } from "vitest";
import type {
  StudentAnalyticsSourceRow,
  StudentInfoSourceRow,
} from "../../types";
import {
  aggregateStudentAnalytics,
  extractCityFromAddress,
} from "../aggregate-analytics";

describe("extractCityFromAddress", () => {
  it("extracts text before the first hyphen, en-dash, or em-dash", () => {
    expect(extractCityFromAddress("Giza - Dokki, St. 129")).toBe("Giza");
    expect(extractCityFromAddress("Alexandria – Smouha, St. 1")).toBe(
      "Alexandria",
    );
    expect(extractCityFromAddress("Cairo — Nasr City")).toBe("Cairo");
  });

  it("falls back to text before the first comma when no dash is present", () => {
    expect(extractCityFromAddress("Mansoura, El-Gomhouria St.")).toBe(
      "Mansoura",
    );
  });

  it("trims and collapses whitespace and returns Unknown when empty", () => {
    expect(extractCityFromAddress("  New   Cairo  - Fifth Settlement ")).toBe(
      "New Cairo",
    );
    expect(extractCityFromAddress("Tanta")).toBe("Tanta");
    expect(extractCityFromAddress("")).toBe("Unknown");
    expect(extractCityFromAddress("   ")).toBe("Unknown");
    expect(extractCityFromAddress(" - Dokki")).toBe("Unknown");
    expect(extractCityFromAddress(null)).toBe("Unknown");
    expect(extractCityFromAddress(undefined)).toBe("Unknown");
  });
});

describe("aggregateStudentAnalytics", () => {
  it("handles zero students with 0 everywhere and no NaN", () => {
    const result = aggregateStudentAnalytics([], []);

    expect(result.totalStudents).toBe(0);
    expect(result.statusBreakdown.map((s) => s.count)).toEqual([0, 0, 0]);
    expect(result.statusBreakdown.map((s) => s.percentage)).toEqual([0, 0, 0]);
    expect(result.balanceBreakdown.map((s) => s.count)).toEqual([
      0, 0, 0, 0, 0,
    ]);
    expect(result.balanceBreakdown.map((s) => s.percentage)).toEqual([
      0, 0, 0, 0, 0,
    ]);
    expect(result.genderBreakdown.map((s) => s.count)).toEqual([0, 0, 0]);
    expect(result.genderBreakdown.map((s) => s.percentage)).toEqual([0, 0, 0]);
    expect(result.cityBreakdown).toEqual([]);
  });

  it("classifies status, balance boundaries, gender, and unmatched info rows accurately", () => {
    const students: StudentAnalyticsSourceRow[] = [
      { student_id: 1, status: " Active ", balance: 0, info_student_id: 10 },
      {
        student_id: 2,
        status: "INACTIVE",
        balance: 199.99,
        info_student_id: 11,
      },
      { student_id: 3, status: "active", balance: 200, info_student_id: 12 },
      { student_id: 4, status: "paused", balance: 499.99, info_student_id: 99 },
      { student_id: 5, status: null, balance: 500, info_student_id: null },
      { student_id: 6, status: "active", balance: 999.99, info_student_id: 13 },
      { student_id: 7, status: "inactive", balance: 1000, info_student_id: 14 },
      { student_id: 8, status: "active", balance: -5, info_student_id: 15 },
      { student_id: 9, status: "active", balance: null, info_student_id: 16 },
      {
        student_id: 10,
        status: "active",
        balance: Number.POSITIVE_INFINITY,
        info_student_id: 17,
      },
    ];

    const infos: StudentInfoSourceRow[] = [
      { info_id: 10, gender: " Male ", address: "Giza - Dokki, St. 129" },
      { info_id: 11, gender: "FEMALE", address: "giza - Mohandessin" },
      { info_id: 12, gender: "male", address: "Cairo, Maadi" },
      { info_id: 13, gender: "non-binary", address: "Alexandria – Stanley" },
      { info_id: 14, gender: null, address: "  " },
      { info_id: 15, gender: "female", address: null },
    ];

    const result = aggregateStudentAnalytics(students, infos);

    expect(result.totalStudents).toBe(10);

    expect(
      result.statusBreakdown.map((s) => [s.label, s.count, s.percentage]),
    ).toEqual([
      ["Active", 6, 60],
      ["Inactive", 2, 20],
      ["Other", 2, 20],
    ]);

    expect(
      result.balanceBreakdown.map((s) => [s.label, s.count, s.percentage]),
    ).toEqual([
      ["0–200", 2, 20],
      ["200–500", 2, 20],
      ["500–1000", 2, 20],
      ["1000+", 1, 10],
      ["Other", 3, 30],
    ]);

    expect(
      result.genderBreakdown.map((s) => [s.label, s.count, s.percentage]),
    ).toEqual([
      ["Male", 2, 20],
      ["Female", 2, 20],
      ["Other", 6, 60],
    ]);

    expect(
      result.cityBreakdown.map((s) => [s.label, s.count, s.percentage]),
    ).toEqual([
      ["Unknown", 6, 60],
      ["Giza", 2, 20],
      ["Alexandria", 1, 10],
      ["Cairo", 1, 10],
    ]);

    for (const breakdown of [
      result.statusBreakdown,
      result.balanceBreakdown,
      result.genderBreakdown,
      result.cityBreakdown,
    ]) {
      const sum = breakdown.reduce((acc, item) => acc + item.count, 0);
      expect(sum).toBe(result.totalStudents);
      for (const item of breakdown) {
        expect(item.description.length).toBeGreaterThan(0);
        expect(Number.isFinite(item.percentage)).toBe(true);
      }
    }
  });

  it("does not add Other cities when there are exactly 10 distinct cities", () => {
    const cityNames = [
      "Cairo",
      "Giza",
      "Alexandria",
      "Tanta",
      "Mansoura",
      "Aswan",
      "Luxor",
      "Suez",
      "Fayoum",
      "Zagazig",
    ];
    const students: StudentAnalyticsSourceRow[] = cityNames.map((_, index) => ({
      student_id: index + 1,
      status: "active",
      balance: 100,
      info_student_id: index + 1,
    }));
    const infos: StudentInfoSourceRow[] = cityNames.map((city, index) => ({
      info_id: index + 1,
      gender: "male",
      address: `${city} - Center`,
    }));

    const result = aggregateStudentAnalytics(students, infos);

    expect(result.cityBreakdown).toHaveLength(10);
    expect(
      result.cityBreakdown.some((s) => s.label === "Other cities"),
    ).toBe(false);
    expect(result.cityBreakdown.map((s) => s.label)).toEqual(
      [...cityNames].sort(),
    );
  });

  it("caps displayed cities at top 10 plus Other cities when >10 distinct cities exist", () => {
    const cityEntries: Array<[string, number]> = [
      ["Cairo", 4],
      ["Giza", 3],
      ["Alexandria", 2],
      ["Aswan", 1],
      ["Asyut", 1],
      ["Benha", 1],
      ["Damietta", 1],
      ["Fayoum", 1],
      ["Ismailia", 1],
      ["Luxor", 1],
      ["Mansoura", 1],
      ["Tanta", 1],
    ];

    const students: StudentAnalyticsSourceRow[] = [];
    const infos: StudentInfoSourceRow[] = [];
    let id = 1;
    for (const [city, count] of cityEntries) {
      for (let i = 0; i < count; i += 1) {
        students.push({
          student_id: id,
          status: "active",
          balance: 100,
          info_student_id: id,
        });
        infos.push({
          info_id: id,
          gender: "female",
          address: `${city} - Main`,
        });
        id += 1;
      }
    }

    const result = aggregateStudentAnalytics(students, infos);

    expect(result.totalStudents).toBe(18);
    expect(result.cityBreakdown).toHaveLength(11);
    expect(result.cityBreakdown[0].label).toBe("Cairo");
    expect(result.cityBreakdown[0].count).toBe(4);
    expect(result.cityBreakdown[10]).toMatchObject({
      label: "Other cities",
      count: 2,
      percentage: 11.1,
    });
    expect(result.cityBreakdown.reduce((sum, s) => sum + s.count, 0)).toBe(18);
  });
});
