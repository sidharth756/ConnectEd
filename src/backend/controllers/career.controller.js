import { z } from 'zod';
import { prisma, checkDbConnection } from '../db/client.js';
import { globalRAGPipeline } from '../../ai/rag/ragPipeline.js';
import { generateStructuredJson, getLastLlmSource } from '../../ai/utils/llmClient.js';

// Validation Schemas
const roadmapSaveSchema = z.object({
  studentId: z.string().min(1, 'Student ID is required'),
  targetRole: z.string().min(2, 'Target role is required'),
  roadmapData: z.record(z.any()).or(z.array(z.any())),
  skillsToAcquire: z.array(z.string()).default([]),
});

async function getRoadmap(req, res, next) {
  try {
    const isConnected = await checkDbConnection();
    if (!isConnected) {
      return res.status(503).json({
        success: false,
        error: { code: 'DATABASE_UNAVAILABLE', message: 'Database service is currently unavailable' },
      });
    }

    const { studentId } = req.params;

    let roadmap = await prisma.careerRoadmap.findFirst({
      where: {
        OR: [{ studentId }, { student: { userId: studentId } }],
      },
      orderBy: { generatedAt: 'desc' },
    });

    if (!roadmap && (studentId === 'student1' || studentId === 'user_101')) {
      // Fall back to demo student1 roadmap only for demo requests
      roadmap = await prisma.careerRoadmap.findFirst({
        orderBy: { generatedAt: 'desc' },
      });
    }

    if (!roadmap) {
      return res.status(404).json({
        success: false,
        error: { code: 'ROADMAP_NOT_FOUND', message: `No roadmap found for student ${studentId}` },
      });
    }

    res.status(200).json({ success: true, data: roadmap, source: 'database' });
  } catch (err) {
    next(err);
  }
}

async function saveRoadmap(req, res, next) {
  try {
    const isConnected = await checkDbConnection();
    if (!isConnected) {
      return res.status(503).json({
        success: false,
        error: { code: 'DATABASE_UNAVAILABLE', message: 'Database service is currently unavailable' },
      });
    }

    const { studentId, targetRole, roadmapData, skillsToAcquire } = req.body;

    let studentProfile = await prisma.studentProfile.findUnique({
      where: { id: studentId },
    });
    if (!studentProfile) {
      studentProfile = await prisma.studentProfile.findUnique({
        where: { userId: studentId },
      });
    }

    if (!studentProfile) {
      // Auto-create student profile specifically for this user if user exists
      const user = await prisma.user.findUnique({
        where: { id: studentId }
      }) || await prisma.user.findFirst({
        where: { id: studentId }
      });

      if (user) {
        studentProfile = await prisma.studentProfile.create({
          data: {
            userId: user.id,
            major: 'Computer Science & Engineering',
            graduationYear: 2026,
            targetRole: targetRole || 'Software Engineer',
          }
        });
      }
    }

    if (!studentProfile) {
      // Fall back to first student profile in DB
      studentProfile = await prisma.studentProfile.findFirst();
    }

    if (!studentProfile) {
      return res.status(404).json({
        success: false,
        error: { code: 'STUDENT_NOT_FOUND', message: `No student profile available for roadmap attachment` },
      });
    }

    const roadmap = await prisma.careerRoadmap.create({
      data: {
        studentId: studentProfile.id,
        targetRole,
        roadmapData,
        skillsToAcquire: skillsToAcquire || [],
      },
    });

    res.status(201).json({
      success: true,
      message: 'Career roadmap saved to database successfully',
      data: roadmap,
      source: 'database',
    });
  } catch (err) {
    next(err);
  }
}

async function generateAIRoadmap(req, res, next) {
  try {
    const { targetRole, timelineWeeks, currentSkills, studentName, bio } = req.body;
    const roleToBuild = targetRole || 'Software Engineer';
    const weeks = Number(timelineWeeks) || 12;
    const skillsArray = Array.isArray(currentSkills) && currentSkills.length > 0
      ? currentSkills
      : ['Git', 'JavaScript', 'Problem Solving'];

    // Fetch alumni profiles for RAG context
    let alumniList = [];
    try {
      const dbAlumni = await prisma.user.findMany({
        where: { role: 'ALUMNI' },
        include: { alumniProfile: true },
      });
      if (dbAlumni && dbAlumni.length > 0) {
        alumniList = dbAlumni.map(a => ({
          id: a.id,
          name: a.name,
          role: a.alumniProfile?.role || 'Senior Engineer',
          company: a.alumniProfile?.company || 'Tech Enterprise',
          skills: a.alumniProfile?.skills || [],
          bio: a.alumniProfile?.bio || ''
        }));
      }
    } catch (e) {}

    // RAG Alumni Context Search
    const ragResult = await globalRAGPipeline.executeSearch(`Career roadmap guidance for ${roleToBuild}`, alumniList, 4);
    const topMentors = (ragResult.matches || []).slice(0, 3).map(m => m.name);

    const isLlmActive = !ragResult.meta?.fallbackMode;
    let modelSource = isLlmActive
      ? (ragResult.meta?.llmProvider === 'gemini'
          ? `Google Gemini (${ragResult.meta?.llmModel || 'gemini-3.5-flash-lite'}) RAG Engine`
          : `Local Ollama (${ragResult.meta?.llmModel || 'Qwen 2.5 3B'}) RAG Engine`)
      : 'ConnectEd RAG Vector Engine';

    const roadmapPrompt = `
You are the AI Career Strategist for ConnectEd.
Create a personalized ${weeks}-week, 4-phase learning roadmap for ${studentName || 'a student'} targeting "${roleToBuild}".
Current skills: ${JSON.stringify(skillsArray)}.
${bio ? `Student bio: "${bio}"` : ''}
Top matched KCE alumni mentors: ${topMentors.join(', ') || 'Verified KCE Alumni'}.

Return ONLY valid JSON matching this exact structure:
{
  "targetRole": "${roleToBuild}",
  "timelineWeeks": ${weeks},
  "skillGapAnalysis": {
    "possessedSkills": ${JSON.stringify(skillsArray)},
    "missingSkills": ["4 to 6 concrete missing skills specific to ${roleToBuild}"],
    "readinessScore": 62,
    "analysisSummary": "Concise personalized skill-gap summary mentioning relevant focus areas and recommended mentors."
  },
  "phases": [
    {
      "phaseNumber": 1,
      "title": "Phase 1 title",
      "duration": "Weeks 1-${Math.max(1, Math.ceil(weeks * 0.25))}",
      "description": "Concrete phase goals",
      "skillsToLearn": ["Skill 1", "Skill 2", "Skill 3"],
      "keyProjects": ["Practical project"],
      "recommendedTopics": ["Topic 1", "Topic 2", "Topic 3"],
      "tasks": [
        { "id": "p1_1", "text": "Actionable task 1", "done": true },
        { "id": "p1_2", "text": "Actionable task 2", "done": false }
      ]
    }
  ]
}
Include exactly 4 chronological phases (phaseNumber 1 through 4).`;

    let generatedRoadmap = null;
    try {
      const llmRoadmap = await generateStructuredJson(roadmapPrompt);
      if (llmRoadmap && Array.isArray(llmRoadmap.phases) && llmRoadmap.phases.length >= 4) {
        const llmSource = getLastLlmSource();
        if (llmSource) {
          modelSource = llmSource.provider === 'gemini'
            ? `Google Gemini (${llmSource.model}) RAG Engine`
            : `Local Ollama (${llmSource.model}) RAG Engine`;
        }
        generatedRoadmap = {
          targetRole: llmRoadmap.targetRole || roleToBuild,
          timelineWeeks: Number(llmRoadmap.timelineWeeks) || weeks,
          skillGapAnalysis: {
            possessedSkills: llmRoadmap.skillGapAnalysis?.possessedSkills || skillsArray,
            missingSkills: llmRoadmap.skillGapAnalysis?.missingSkills || ['System Design', 'Cloud Deployment'],
            readinessScore: Number(llmRoadmap.skillGapAnalysis?.readinessScore) || 62,
            analysisSummary: llmRoadmap.skillGapAnalysis?.analysisSummary || `Personalized roadmap for ${roleToBuild}.`,
          },
          phases: llmRoadmap.phases.slice(0, 4).map((p, idx) => ({
            phaseNumber: Number(p.phaseNumber) || idx + 1,
            title: p.title || `Phase ${idx + 1}`,
            duration: p.duration || `Weeks ${idx * 3 + 1}-${idx * 3 + 3}`,
            description: p.description || '',
            skillsToLearn: Array.isArray(p.skillsToLearn) ? p.skillsToLearn : [],
            keyProjects: Array.isArray(p.keyProjects) ? p.keyProjects : [],
            recommendedTopics: Array.isArray(p.recommendedTopics) ? p.recommendedTopics : [],
            tasks: Array.isArray(p.tasks) && p.tasks.length > 0
              ? p.tasks.map((t, tIdx) => ({
                  id: t.id || `p${idx + 1}_${tIdx + 1}`,
                  text: t.text || String(t),
                  done: Boolean(t.done),
                }))
              : [{ id: `p${idx + 1}_1`, text: `Complete ${p.title || `Phase ${idx + 1}`} milestone`, done: false }],
          })),
        };
      }
    } catch (e) {
      console.warn('[Career Roadmap] LLM roadmap generation fallback:', e.message);
    }

    if (!generatedRoadmap) {
      generatedRoadmap = {
        targetRole: roleToBuild,
        timelineWeeks: weeks,
        skillGapAnalysis: {
          possessedSkills: skillsArray,
          missingSkills: ['System Architecture & Scalability', 'Docker & Kubernetes Containerization', 'Cloud Infrastructure Deployment', 'Distributed Microservices'],
          readinessScore: skillsArray.length > 3 ? 72 : 55,
          analysisSummary: `RAG Analysis (${modelSource}): Target alignment evaluated for ${roleToBuild}. Top recommended KCE alumni mentors for your preparation loop: ${topMentors.join(', ') || 'Verified KCE Alumni'}.`
        },
        phases: [
          {
            phaseNumber: 1,
            title: `Core Fundamentals & Prerequisite Stack for ${roleToBuild}`,
            duration: `Weeks 1-${Math.ceil(weeks * 0.25)}`,
            description: `Strengthen fundamental concepts, data structures, and foundational tooling required for ${roleToBuild} placement.`,
            skillsToLearn: ['Data Structures & Algorithms', 'Linux Administration', 'Git Branching & PR Workflow'],
            keyProjects: ['Automated Build & CI/CD Pipeline Suite'],
            recommendedTopics: ['Async I/O Architecture', 'Clean Code Principles', 'Object-Oriented Design'],
            tasks: [
              { id: 'p1_1', text: 'Complete Data Structures & Algorithms Benchmark Assessment', done: true },
              { id: 'p1_2', text: 'Configure Linux CLI & Automated Git Workflow Pipeline', done: true }
            ]
          },
          {
            phaseNumber: 2,
            title: `Deep-Dive Stack Mastery & Microservices`,
            duration: `Weeks ${Math.ceil(weeks * 0.25) + 1}-${Math.ceil(weeks * 0.5)}`,
            description: `Master high-throughput backend services, database schema design, and containerized local development.`,
            skillsToLearn: ['Docker & Docker Compose', 'PostgreSQL Query Tuning', 'REST & GraphQL APIs'],
            keyProjects: ['Containerized Multi-Service Distributed Web Application'],
            recommendedTopics: ['Database Indexing Strategies', 'JWT Authentication & OAuth2', 'Redis Caching'],
            tasks: [
              { id: 'p2_1', text: 'Build Production-Grade RESTful Microservice with Auth', done: false },
              { id: 'p2_2', text: 'Containerize Application Services with Docker Compose', done: false }
            ]
          },
          {
            phaseNumber: 3,
            title: 'Cloud Infrastructure & Automated CI/CD Deployment',
            duration: `Weeks ${Math.ceil(weeks * 0.5) + 1}-${Math.ceil(weeks * 0.75)}`,
            description: 'Deploy production applications onto cloud infrastructure with continuous delivery and live monitoring.',
            skillsToLearn: ['AWS EC2 / S3 / Lambda', 'GitHub Actions CI/CD', 'Prometheus & Grafana Monitoring'],
            keyProjects: [`Production-Grade ${roleToBuild} Portfolio Showcase`],
            recommendedTopics: ['Cloud Cost Optimization', 'Continuous Integration & Delivery', 'Log Aggregation'],
            tasks: [
              { id: 'p3_1', text: 'Deploy Multi-Container Application Stack to AWS Cloud', done: false },
              { id: 'p3_2', text: 'Implement Automated GitHub Actions CI/CD Release Pipeline', done: false }
            ]
          },
          {
            phaseNumber: 4,
            title: 'System Design & Alumni Mentor Interview Loop',
            duration: `Weeks ${Math.ceil(weeks * 0.75) + 1}-${weeks}`,
            description: `Prepare for technical interview loops, system design sessions, and resume reviews with matched KCE alumni.`,
            skillsToLearn: ['System Design Architecture', 'Load Balancing & Rate Limiting', 'Mock Interview Prep'],
            keyProjects: ['Interactive Architecture Diagram & Production Documentation'],
            recommendedTopics: ['Distributed Caching', 'Horizontal Scaling & Message Queues', 'Alumni Mock Interview'],
            tasks: [
              { id: 'p4_1', text: 'Complete Mock System Design & Technical Interview Session', done: false },
              { id: 'p4_2', text: 'Conduct Portfolio Review & Direct Job Referral Chat with KCE Alum', done: false }
            ]
          }
        ]
      };
    }

    return res.status(200).json({
      success: true,
      source: modelSource,
      data: generatedRoadmap
    });
  } catch (err) {
    next(err);
  }
}

export {
  getRoadmap,
  saveRoadmap,
  generateAIRoadmap,
  roadmapSaveSchema,
};
