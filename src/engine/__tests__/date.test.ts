/** Date and time functions (1900 date system). Sources: Microsoft support pages of each function. */
import { describe } from 'vitest';
import { E, TODAY_SERIAL, excelCases } from './helpers';

describe('DATE, YEAR, MONTH, DAY', () => {
  excelCases({ A1: 46096 }, [
    ['=DATE(2026,3,15)', 46096],
    ['=DATE(2026,1,1)', 46023],
    ['=DATE(26,1,1)', 9498, 'years 0-1899 are added to 1900'],
    ['=DATE(2026,14,1)', 46419, 'month overflow carries to next year'],
    ['=DATE(2026,3,0)', 46081, 'day 0 is the last day of the previous month'],
    ['=DATE(2026,3,-1)', 46080],
    ['=DATE(9999,12,31)', 2958465],
    ['=DATE(10000,1,1)', E.NUM],
    ['=DATE(-1,1,1)', E.NUM],
    ['=DATE(1900,2,29)', 60, 'fake 29/02/1900 inherited from Lotus 1-2-3'],
    ['=DATE(1900,3,1)', 61],
    ['=DATE(1900,1,1)', 1],
    ['=YEAR(A1)', 2026],
    ['=MONTH(A1)', 3],
    ['=DAY(A1)', 15],
    ['=DAY(60)', 29],
    ['=MONTH(60)', 2],
    ['=DAY(61)', 1],
    ['=YEAR(0)', 1900],
    ['=MONTH(0)', 1],
    ['=DAY(0)', 0],
    ['=YEAR(-1)', E.NUM],
    ['=DAY(46096.75)', 15, 'time part ignored'],
    ['=DATE(2026,3,15)-DATE(2026,1,1)', 73, 'subtracting dates gives days'],
  ]);
});

describe('TODAY, NOW', () => {
  excelCases({}, [
    ['=TODAY()', TODAY_SERIAL],
    ['=INT(NOW())', TODAY_SERIAL],
  ]);
});

describe('WEEKDAY', () => {
  excelCases({ A1: 46096 }, [
    ['=WEEKDAY(A1)', 1, '15/03/2026 is a Sunday'],
    ['=WEEKDAY(A1,2)', 7],
    ['=WEEKDAY(A1,3)', 6],
    ['=WEEKDAY(46083)', 2, 'Monday'],
    ['=WEEKDAY(46083,2)', 1],
    ['=WEEKDAY(46083,11)', 1],
    ['=WEEKDAY(46083,16)', 3, 'type 16: Saturday = 1'],
    ['=WEEKDAY(A1,4)', E.NUM],
    ['=WEEKDAY(1)', 1, 'UNVERIFIED #28: Excel treats 01/01/1900 as a Sunday'],
  ]);
});

describe('TIME, HOUR, MINUTE, SECOND', () => {
  excelCases({}, [
    ['=TIME(12,0,0)', 0.5],
    ['=TIME(6,30,0)', 0.2708333333333333],
    ['=TIME(25,0,0)', 1 / 24, 'hours wrap past 24'],
    ['=HOUR(0.75)', 18],
    ['=MINUTE(0.2708333333333333)', 30],
    ['=SECOND(TIME(1,2,3))', 3],
    ['=HOUR(46096.5)', 12],
  ]);
});

describe('DATEDIF', () => {
  excelCases({ A1: 36666, B1: 46096 }, [
    ['=DATEDIF(A1,B1,"Y")', 25],
    ['=DATEDIF(A1,B1,"M")', 309],
    ['=DATEDIF(A1,B1,"D")', 9430],
    ['=DATEDIF(A1,B1,"YM")', 9],
    ['=DATEDIF(A1,B1,"YD")', 299],
    ['=DATEDIF(A1,B1,"y")', 25, 'unit is case-insensitive'],
    ['=DATEDIF(B1,A1,"Y")', E.NUM, 'start after end'],
    ['=DATEDIF(A1,B1,"X")', E.NUM],
  ]);
});

describe('NETWORKDAYS, WORKDAY, EDATE, EOMONTH, DAYS', () => {
  // 46083 = Mon 02/03/2026, 46094 = Fri 13/03/2026, 46086 = Thu 05/03/2026
  excelCases({ A1: 46083, B1: 46094, C1: 46086 }, [
    ['=NETWORKDAYS(A1,B1)', 10, 'both ends included'],
    ['=NETWORKDAYS(A1,B1,C1)', 9, 'minus holidays'],
    ['=NETWORKDAYS(B1,A1)', -10],
    ['=NETWORKDAYS(A1,A1)', 1],
    ['=NETWORKDAYS.INTL(A1,B1,11)', 11, 'weekend = Sunday only'],
    ['=NETWORKDAYS.INTL(A1,B1,"0000011")', 10],
    ['=NETWORKDAYS.INTL(A1,B1,1,C1)', 9],
    ['=WORKDAY(B1,1)', 46097, 'Friday + 1 working day = Monday'],
    ['=WORKDAY(A1,10)', 46097],
    ['=WORKDAY(A1,-1)', 46080],
    ['=EDATE(46053,1)', 46081, '31/01 + 1 month = 28/02'],
    ['=EDATE(46096,-2)', 46037],
    ['=EOMONTH(46096,0)', 46112],
    ['=EOMONTH(46096,1)', 46142],
    ['=EOMONTH(46096,-1)', 46081],
    ['=DAYS(B1,A1)', 11],
    ['=DAYS(A1,B1)', -11],
  ]);
});
