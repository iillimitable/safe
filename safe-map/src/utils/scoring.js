/**
 * Calculates the safety score based on the 15 questions.
 * @param {Object} responses - Object containing answers to 15 questions
 * @returns {number} Final Safety Score (0-100)
 */
const calculateSafetyScore = (responses = {}) => {
    let score = 0;

    // 1. Overall Safety (25 points)
    // Q1: Overall rating (1-5) -> 12.5 points
    const q1 = parseInt(responses.q1, 10) || 3;
    score += (q1 / 5) * 12.5;

    // Q2: Walking alone -> 7.5 points
    // 4: Yes (Day & Night), 3: Only Day, 2: Not at Night, 1: Not at All
    const q2 = parseInt(responses.q2, 10) || 2;
    score += (q2 / 4) * 7.5;

    // Q3: Crime witnessed (Penalty handled separately) -> 5 points if No
    if (responses.q3 === 'No') score += 5;

    // 2. Infrastructure (20 points)
    // Q4: Street lighting (1-5) -> 6 points
    const q4 = parseInt(responses.q4, 10) || 3;
    score += (q4 / 5) * 6;

    // Q5: Crowded (1-4) -> 5 points
    // 4: Always, 3: Sometimes, 2: Rarely, 1: Almost Empty
    const q5 = parseInt(responses.q5, 10) || 2;
    score += (q5 / 4) * 5;

    // Q6: CCTV (1-3) -> 5 points
    // 3: Many, 2: Few, 1: None
    const q6 = parseInt(responses.q6, 10) || 1;
    score += (q6 / 3) * 5;

    // Q7: Clean (1-4) -> 4 points
    const q7 = parseInt(responses.q7, 10) || 2;
    score += (q7 / 4) * 4;

    // 3. Law & Order (15 points)
    // Q8: Police patrol (1-4) -> 8 points
    const q8 = parseInt(responses.q8, 10) || 2;
    score += (q8 / 4) * 8;

    // Q9: Emergency help (1-4) -> 7 points
    const q9 = parseInt(responses.q9, 10) || 2;
    score += (q9 / 4) * 7;

    // 4. Time-Based (20 points)
    // Q10: Day safety (1-5) -> 8 points
    const q10 = parseInt(responses.q10, 10) || 3;
    score += (q10 / 5) * 8;

    // Q11: Night safety (1-5) -> 12 points
    const q11 = parseInt(responses.q11, 10) || 3;
    score += (q11 / 5) * 12;

    // 5. Gender Safety (15 points)
    // Q12: Safe for women (1-5) -> 10 points
    const q12 = parseInt(responses.q12, 10) || 3;
    score += (q12 / 5) * 10;

    // Q13: Harassment (Penalty handled separately) -> 5 points if No
    if (responses.q13 === 'No') score += 5;

    // 6. Incident Reporting (5 points)
    // Q14: Issue common -> 5 points if No major issues
    const q14Response = responses.q14;
    const isNoIssues = Array.isArray(q14Response)
        ? (q14Response.includes('No major issues') && q14Response.length === 1)
        : q14Response === 'No major issues';

    if (isNoIssues) score += 5;

    // Penalties
    let penalty = 0;
    if (responses.q3 === 'Yes') penalty += 5;
    if (responses.q13 === 'Yes') penalty += 5;
    if (responses.q3 === 'Yes' && responses.q13 === 'Yes') penalty += 5; // Extra penalty

    score -= penalty;

    // Normalize and Clamp
    return Math.max(0, Math.min(100, Math.round(score)));
};

/**
 * Maps a 0-100 safety score to the existing Safe Map safety category thresholds.
 */
const getSafetyLevel = (score) => {
    if (score >= 80) return { label: 'Very Safe', color: '#10b981', tier: 'Safe' };
    if (score >= 60) return { label: 'Safe', color: '#84cc16', tier: 'Safe' };
    if (score >= 40) return { label: 'Moderate', color: '#f59e0b', tier: 'Moderate' };
    if (score >= 20) return { label: 'Risky', color: '#f97316', tier: 'Unsafe' };
    return { label: 'Very Unsafe', color: '#ef4444', tier: 'Unsafe' };
};

const SCALE_QUESTIONS = [
    {
        id: 'q1',
        question: '1. Overall area safety rating',
        max: 5,
        labels: { '1': 'Unsafe', '2': '2', '3': '3', '4': '4', '5': 'Safe' },
    },
    {
        id: 'q2',
        question: '2. Safe walking alone',
        max: 4,
        labels: { '4': 'Yes (Day & Night)', '3': 'Only Day', '2': 'Not at Night', '1': 'Not at All' },
    },
    {
        id: 'q4',
        question: '4. Street lighting at night',
        max: 5,
        labels: { '5': 'Very Good', '4': '4', '3': '3', '2': '2', '1': 'Very Poor' },
    },
    {
        id: 'q5',
        question: '5. Area crowd level',
        max: 4,
        labels: { '4': 'Always Crowded', '3': 'Sometimes', '2': 'Rarely', '1': 'Almost Empty' },
    },
    {
        id: 'q6',
        question: '6. CCTV camera visibility',
        max: 3,
        labels: { '3': 'Many', '2': 'Few', '1': 'None' },
    },
    {
        id: 'q7',
        question: '7. Cleanliness & maintenance',
        max: 4,
        labels: { '4': 'Very Clean', '3': 'Clean', '2': 'Average', '1': 'Dirty' },
    },
    {
        id: 'q8',
        question: '8. Police patrol frequency',
        max: 4,
        labels: { '4': 'Frequently', '3': 'Sometimes', '2': 'Rarely', '1': 'Never' },
    },
    {
        id: 'q9',
        question: '9. Emergency help availability',
        max: 4,
        labels: { '4': 'Very Easy', '3': 'Manageable', '2': 'Difficult', '1': 'Not Available' },
    },
    {
        id: 'q10',
        question: '10. Daytime safety',
        max: 5,
        labels: { '1': '1', '2': '2', '3': '3', '4': '4', '5': '5' },
    },
    {
        id: 'q11',
        question: '11. Nighttime safety',
        max: 5,
        labels: { '1': '1', '2': '2', '3': '3', '4': '4', '5': '5' },
    },
    {
        id: 'q12',
        question: '12. Safety for women',
        max: 5,
        labels: { '5': 'Very Safe', '4': '4', '3': '3', '2': '2', '1': 'Very Unsafe' },
    },
];

const roundOne = (val) => Math.round(val * 10) / 10;

/**
 * Aggregates matching safety reports within a geographic radius using existing scoring methodology.
 */
const aggregateSafetyReports = (reports = []) => {
    const count = reports.length;
    if (count === 0) {
        return {
            totalReviews: 0,
            overallSafetyScore: null,
            safetyLevel: null,
            averageRatings: null,
            categories: null,
            daySafety: null,
            nightSafety: null,
            issues: {},
            genderCounts: { Male: 0, Female: 0, Other: 0 },
            genderPercentages: { Male: '0.0', Female: '0.0', Other: '0.0' },
            questionResults: [],
            descriptions: [],
            message: 'No community safety reviews are available within this 100-meter radius yet.',
        };
    }

    const totalScore = reports.reduce((acc, r) => {
        const score = typeof r.calculatedSafetyScore === 'number'
            ? r.calculatedSafetyScore
            : calculateSafetyScore(r.responses || {});
        return acc + score;
    }, 0);
    const overallSafetyScore = Math.round(totalScore / count);
    const safetyLevel = getSafetyLevel(overallSafetyScore);

    const avgQuestion = (key) => {
        let sum = 0;
        let answered = 0;
        for (const r of reports) {
            const parsed = parseInt(r.responses?.[key], 10);
            if (Number.isFinite(parsed)) {
                sum += parsed;
                answered += 1;
            }
        }
        return answered > 0 ? roundOne(sum / answered) : 0;
    };

    const categories = {
        Overall: avgQuestion('q1'),
        Lighting: avgQuestion('q4'),
        CCTV: avgQuestion('q6'),
        Police: avgQuestion('q8'),
        'Women Safety': avgQuestion('q12'),
    };

    const daySafety = avgQuestion('q10');
    const nightSafety = avgQuestion('q11');

    const averageRatings = {
        overall: categories.Overall,
        walkingAlone: avgQuestion('q2'),
        streetLighting: categories.Lighting,
        crowdLevel: avgQuestion('q5'),
        cctvCoverage: categories.CCTV,
        cleanliness: avgQuestion('q7'),
        policePatrol: categories.Police,
        emergencyHelp: avgQuestion('q9'),
        daySafety,
        nightSafety,
        womenSafety: categories['Women Safety'],
    };

    const issues = reports.reduce((acc, r) => {
        const rawIssues = r.responses?.q14;
        const issueList = Array.isArray(rawIssues) ? rawIssues : (rawIssues ? [rawIssues] : ['None']);
        issueList.forEach((issue) => {
            acc[issue] = (acc[issue] || 0) + 1;
        });
        return acc;
    }, {});

    const genderCounts = reports.reduce((acc, r) => {
        const gender = r.userId?.gender || 'Unknown';
        acc[gender] = (acc[gender] || 0) + 1;
        return acc;
    }, { Male: 0, Female: 0, Other: 0 });

    const genderPercentages = {
        Male: ((genderCounts.Male / count) * 100).toFixed(1),
        Female: ((genderCounts.Female / count) * 100).toFixed(1),
        Other: ((genderCounts.Other / count) * 100).toFixed(1),
    };

    const yesNoStats = (key) => {
        let yes = 0;
        let no = 0;
        for (const r of reports) {
            if (r.responses?.[key] === 'Yes') yes += 1;
            else if (r.responses?.[key] === 'No') no += 1;
        }
        const total = yes + no;
        return {
            yes,
            no,
            yesPercentage: total > 0 ? Math.round((yes / total) * 100) : 0,
        };
    };

    const q3Stats = yesNoStats('q3');
    const q13Stats = yesNoStats('q13');

    const questionResults = [
        ...SCALE_QUESTIONS.map((q) => {
            const distribution = {};
            let sum = 0;
            let answered = 0;
            for (const r of reports) {
                const raw = r.responses?.[q.id];
                const num = parseInt(raw, 10);
                if (Number.isFinite(num)) {
                    sum += num;
                    answered += 1;
                    const label = q.labels[String(num)] || String(num);
                    distribution[label] = (distribution[label] || 0) + 1;
                }
            }
            return {
                id: q.id,
                type: 'scale',
                question: q.question,
                average: answered > 0 ? roundOne(sum / answered) : 0,
                max: q.max,
                distribution,
            };
        }),
        {
            id: 'q3',
            type: 'boolean',
            question: '3. Experienced or witnessed crime',
            counts: { Yes: q3Stats.yes, No: q3Stats.no },
            yesPercentage: q3Stats.yesPercentage,
        },
        {
            id: 'q13',
            type: 'boolean',
            question: '13. Observed harassment or suspicious behavior',
            counts: { Yes: q13Stats.yes, No: q13Stats.no },
            yesPercentage: q13Stats.yesPercentage,
        },
        {
            id: 'q14',
            type: 'multi',
            question: '14. Common issues reported',
            counts: issues,
        },
    ];

    const descriptions = reports
        .filter((r) => r.comments && r.comments.trim() !== '')
        .map((r) => ({
            text: r.comments,
            gender: r.userId?.gender || 'Unknown',
            areaName: r.areaName,
            score: r.calculatedSafetyScore,
            createdAt: r.createdAt,
        }));

    return {
        totalReviews: count,
        overallSafetyScore,
        safetyLevel,
        averageRatings,
        categories,
        daySafety,
        nightSafety,
        issues,
        genderCounts,
        genderPercentages,
        questionResults,
        descriptions,
    };
};

module.exports = {
    calculateSafetyScore,
    getSafetyLevel,
    aggregateSafetyReports,
};
