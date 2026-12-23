import alumniMockData from '../../ai/data/alumniMockData.js';
import { globalRAGPipeline } from '../../ai/rag/ragPipeline.js';
import { generateText, generateStructuredJson, getLastLlmSource } from '../../ai/utils/llmClient.js';
import { prisma } from '../db/client.js';
import { extractText } from 'unpdf';
import mammoth from 'mammoth';

export async function handleCopilotQuery(req, res, next) {
  try {
    const { prompt, userGoal, currentSkills } = req.body;
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ success: false, error: 'Prompt query is required' });
    }

    // Fetch alumni database
    let alumniList = alumniMockData;
    try {
      const dbAlumni = await prisma.user.findMany({
        where: { role: 'ALUMNI' },
        include: { alumniProfile: true },
      });
      if (dbAlumni && dbAlumni.length > 0) {
        alumniList = dbAlumni.map(item => ({
          id: item.id,
          name: item.name,
          role: item.alumniProfile?.role || 'Software Engineer',
          title: item.alumniProfile?.role || 'Software Engineer',
          company: item.alumniProfile?.company || 'Tech Enterprise',
          skills: item.alumniProfile?.skills || [],
          bio: item.alumniProfile?.bio || '',
          availability: item.alumniProfile?.availability || 'Available for Mentorship',
          graduationYear: item.alumniProfile?.graduationYear || 2021,
          impactScore: item.alumniProfile?.impactScore || 850
        }));
      }
    } catch (e) {}

    // Execute RAG Search directly on the user's explicit query
    const searchQuery = prompt.trim();
    const ragResult = await globalRAGPipeline.executeSearch(searchQuery, alumniList, 5);

    const isLlmActive = !ragResult.meta?.fallbackMode;
    const providerName = ragResult.meta?.llmProvider === 'gemini'
      ? `Google Gemini (${ragResult.meta?.llmModel || 'gemini-3.5-flash-lite'}) RAG Engine`
      : `Local Ollama (${ragResult.meta?.llmModel || 'Granite 4.2 3B'}) RAG Engine`;
    let modelSource = isLlmActive ? providerName : 'ConnectEd RAG Vector Search';

    const suggestedAlumni = (ragResult.matches || []).map(m => {
      const orig = alumniList.find(a => String(a.id) === String(m.alumniId) || a.name === m.name) || {};
      return {
        id: m.alumniId || orig.id,
        name: m.name || orig.name,
        role: m.role || orig.role || orig.title,
        title: m.role || orig.role || orig.title,
        company: m.company || orig.company,
        avatar: orig.avatarUrl || orig.avatar || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2',
        avatarUrl: orig.avatarUrl || orig.avatar || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2',
        skills: m.matchedSkills || orig.skills || [],
        matchReason: m.reason || orig.matchReason || `Expertise in ${(orig.skills || []).slice(0, 3).join(', ')} as ${orig.role} @ ${orig.company}.`,
        matchScore: m.matchScore || 92,
        impactScore: orig.impactScore || 850,
        availability: orig.availability || 'Available for Mentorship'
      };
    });

    const llmPrompt = `
You are the ConnectEd AI Career Copilot, an intelligent NLP Career & Mentorship Advisor for Karpagam College of Engineering (KCE) and its alumni network.

USER'S EXPLICIT QUERY:
"${prompt}"

BACKGROUND USER PROFILE (Optional Context Only):
- Student Name: ${userGoal?.studentName || 'Student'}
- College / University: ${userGoal?.university || 'Karpagam College of Engineering (KCE)'}
- Default Target Goal: ${userGoal?.targetRole || 'Software Engineer'} ${userGoal?.targetCompany ? `@ ${userGoal?.targetCompany}` : ''}
- Current Skills: ${(currentSkills || userGoal?.currentSkills || []).join(', ') || 'Software Engineering'}

RETRIEVED KCE ALUMNI MENTORS (RAG Vector Match for "${prompt}"):
${JSON.stringify(suggestedAlumni.map((a, idx) => ({
  index: idx + 1,
  name: a.name,
  role: a.title,
  company: a.company,
  skills: a.skills,
  matchScore: `${a.matchScore}%`,
  reason: a.matchReason
})), null, 2)}

CRITICAL SYSTEM INSTRUCTIONS:
1. YOUR TOP PRIORITY IS THE USER'S EXPLICIT QUERY: "${prompt}". Answer what the user specifically asked for! If they ask about Frontend Development, Mobile, Cloud, or a specific topic, focus 100% on that topic and the retrieved alumni matching that topic.
2. DO NOT force their background profile goal (e.g. AI Engineer) if their current query is about something else (e.g. Frontend Development).
3. Address the student's college accurately if mentioning it (${userGoal?.university || 'Karpagam College of Engineering (KCE)'} — never say Kathir College of Engineering).
4. Directly answer the user query in a clear, encouraging, executive AI advisor tone.
5. Highlight why each retrieved alumnus is relevant to the user's specific prompt ("${prompt}").
6. Format your response cleanly using Markdown sections (e.g., ### 🎯 Strategic Career Alignment, ### 👥 Top Recommended Alumni Mentors, ### 🚀 Actionable Next Steps).
`;

    let generatedText = await generateText(llmPrompt);
    if (generatedText && generatedText.trim().length < 25) {
      // Retry once if model returned an aborted/truncated fragment such as "###"
      generatedText = await generateText(llmPrompt);
    }
    const textSource = getLastLlmSource();
    if (generatedText && generatedText.trim().length >= 25 && textSource) {
      modelSource = textSource.provider === 'gemini'
        ? `Google Gemini (${textSource.model}) RAG Engine`
        : `Local Ollama (${textSource.model}) RAG Engine`;
    } else {
      generatedText = null;
    }

    if (!generatedText) {
      // Clean fallback formatting if offline
      const header = `🤖 **ConnectEd AI Copilot Analysis** (${modelSource})\n\nBased on your query "${prompt}" targeting **${userGoal?.targetRole || 'Software Engineering'}**, I evaluated our verified alumni network. Here is your guidance:`;
      const itemized = suggestedAlumni.map((a, idx) => 
        `### ${idx + 1}. **${a.name}** (*${a.title} @ ${a.company}*) • **${a.matchScore}% Match**\n💡 **Why Ideal:** ${a.matchReason}`
      ).join('\n\n');
      generatedText = `${header}\n\n${itemized}`;
    }

    return res.status(200).json({
      success: true,
      source: modelSource,
      text: generatedText,
      suggestedAlumni: suggestedAlumni,
      meta: ragResult.meta
    });
  } catch (err) {
    next(err);
  }
}

const RESOURCE_CTA_MAP = {
  Documentation: 'Read Docs',
  Video: 'Watch Video',
  Tutorial: 'Learn Tutorial',
  Course: 'View Course',
  Practice: 'Practice Problems',
  Project: 'View Project',
};

function buildFallbackTopicResources(topic, maxResults = 3) {
  const encoded = encodeURIComponent(topic);
  const items = [
    {
      id: `res_${Date.now()}_doc`,
      title: `${topic} — Official Documentation & Reference`,
      url: `https://developer.mozilla.org/en-US/search?q=${encoded}`,
      category: 'Documentation',
      source: 'developer.mozilla.org',
      snippet: `Official reference guides and API documentation for ${topic}.`,
      score: 0.94,
      topic,
      phaseNumber: 1,
      ctaText: 'Read Docs',
    },
    {
      id: `res_${Date.now()}_vid`,
      title: `${topic} — Video Walkthrough & Tutorial`,
      url: `https://www.youtube.com/results?search_query=${encoded}+tutorial`,
      category: 'Video',
      source: 'youtube.com',
      snippet: `Step-by-step video lessons covering ${topic} fundamentals and real-world examples.`,
      score: 0.9,
      topic,
      phaseNumber: 1,
      ctaText: 'Watch Video',
    },
    {
      id: `res_${Date.now()}_prj`,
      title: `${topic} — Open Source Projects on GitHub`,
      url: `https://github.com/search?q=${encoded}&type=repositories`,
      category: 'Project',
      source: 'github.com',
      snippet: `Community open-source repositories and reference implementations for ${topic}.`,
      score: 0.88,
      topic,
      phaseNumber: 1,
      ctaText: 'View Project',
    },
  ];
  return items.slice(0, Math.max(1, Math.min(6, Number(maxResults) || 3)));
}

export async function handleSearchResources(req, res, next) {
  try {
    const { topic, targetRole = '', maxResults = 3 } = req.body || {};
    if (!topic || typeof topic !== 'string' || !topic.trim()) {
      return res.status(400).json({ success: false, error: 'Topic string cannot be empty' });
    }

    const cleanTopic = topic.trim();
    const limit = Math.max(1, Math.min(6, Number(maxResults) || 3));

    const prompt = `
Suggest ${limit} real, well-known, high-quality free learning resources for the topic "${cleanTopic}"${targetRole ? ` (for someone aiming to become a ${targetRole})` : ''}.
Use ONLY real canonical URLs (official docs like docs.python.org, react.dev, postgresql.org, docs.docker.com, developer.mozilla.org, kubernetes.io, spring.io, or github.com/youtube.com/leetcode.com search/topic pages).
Each item must use one of these exact categories: "Documentation", "Video", "Tutorial", "Course", "Practice", "Project".

Return ONLY valid JSON:
{
  "resources": [
    {
      "title": "Resource Title",
      "url": "https://...",
      "category": "Documentation",
      "source": "domain.com",
      "snippet": "1-sentence description"
    }
  ]
}`;

    const aiRes = await generateStructuredJson(prompt);
    const rawList = Array.isArray(aiRes?.resources) ? aiRes.resources : [];
    const formatted = rawList
      .filter((r) => r && typeof r.url === 'string' && /^https?:\/\//i.test(r.url))
      .slice(0, limit)
      .map((r, idx) => {
        const category = RESOURCE_CTA_MAP[r.category] ? r.category : 'Tutorial';
        return {
          id: `res_${Date.now()}_${idx}`,
          title: r.title || `${cleanTopic} Resource`,
          url: r.url,
          category,
          source: r.source || 'web',
          snippet: r.snippet || `Curated study resource for ${cleanTopic}.`,
          score: 0.92 - idx * 0.03,
          topic: cleanTopic,
          phaseNumber: 1,
          ctaText: RESOURCE_CTA_MAP[category],
        };
      });

    return res.status(200).json(formatted.length > 0 ? formatted : buildFallbackTopicResources(cleanTopic, limit));
  } catch (err) {
    next(err);
  }
}

async function extractTextFromResumeInput({ text = '', fileName = '', fileBase64 = '', mimeType = '' }) {
  let extracted = '';

  if (fileBase64 && typeof fileBase64 === 'string') {
    const cleanBase64 = fileBase64.includes(',') ? fileBase64.split(',').pop() : fileBase64;
    const buffer = Buffer.from(cleanBase64, 'base64');
    const lowerName = (fileName || '').toLowerCase();
    const lowerMime = (mimeType || '').toLowerCase();

    if (lowerName.endsWith('.pdf') || lowerMime.includes('pdf')) {
      const pdfData = await extractText(new Uint8Array(buffer), { mergePages: true });
      extracted = Array.isArray(pdfData?.text) ? pdfData.text.join('\n') : (pdfData?.text || '');
    } else if (lowerName.endsWith('.docx') || lowerMime.includes('wordprocessingml')) {
      const docxRes = await mammoth.extractRawText({ buffer });
      extracted = docxRes?.value || '';
    } else {
      extracted = buffer.toString('utf8');
    }
  }

  const trimmedManual = typeof text === 'string' && !text.startsWith('[Uploaded Document:') ? text.trim() : '';
  return [extracted.trim(), trimmedManual].filter(Boolean).join('\n\n').trim();
}

export async function handleParseResume(req, res, next) {
  try {
    const { text = '', fileName = '', fileBase64 = '', mimeType = '' } = req.body || {};

    let rawResumeText = '';
    try {
      rawResumeText = await extractTextFromResumeInput({ text, fileName, fileBase64, mimeType });
    } catch (extractErr) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'RESUME_EXTRACTION_FAILED',
          message: `Could not read ${fileName || 'uploaded file'}: ${extractErr.message}`,
        },
      });
    }

    if (!rawResumeText || rawResumeText.length < 20) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'EMPTY_RESUME_TEXT',
          message: 'Could not extract readable text from the resume. If this is a scanned image PDF, please paste your resume text directly.',
        },
      });
    }

    const clippedText = rawResumeText.slice(0, 12000);
    const parsePrompt = `
You are an expert AI Resume & Career Profile Extractor for ConnectEd.
Extract structured, accurate career profile details from the candidate's resume text below.

RULES:
1. Extract ONLY facts supported by the resume (never invent fake GitHub/LinkedIn URLs, fake certifications, or fake GPAs—use "" if absent).
2. Normalize technical skills into concise canonical names (e.g. ["Python", "React", "PostgreSQL", "Docker"]).
3. Write a concise, professional 2-3 sentence executive summary/bio based strictly on their resume.
4. Estimate a realistic readinessScore (45 to 95) based on technical breadth, projects, and experience.

RESUME TEXT:
"""
${clippedText}
"""

Return ONLY valid JSON matching this exact structure:
{
  "name": "Full Name or empty string",
  "email": "email or empty string",
  "headline": "Concise 4-8 word professional headline",
  "specialization": "2-4 core focus areas comma-separated",
  "university": "College or University name or empty string",
  "major": "Degree / Branch or empty string",
  "graduationYear": 2026,
  "gpa": "GPA/CGPA as string or empty string",
  "targetRole": "Best matching target job role",
  "targetCompany": "Target company if mentioned, else empty string",
  "targetIndustry": "Relevant industry sector",
  "yearsOfExperience": 0,
  "skills": ["Skill1", "Skill2"],
  "summary": "2-3 sentence professional executive summary",
  "bio": "Same 2-3 sentence executive summary",
  "certifications": "Certifications/honors comma-separated or empty string",
  "featuredProject": "Top project name + brief impact or empty string",
  "experienceHistory": "Concise internship/work summary or empty string",
  "githubUrl": "GitHub URL if present, else empty string",
  "linkedinUrl": "LinkedIn URL if present, else empty string",
  "portfolioUrl": "Portfolio URL if present, else empty string",
  "readinessScore": 75
}`;

    const parsed = await generateStructuredJson(parsePrompt);
    if (!parsed || typeof parsed !== 'object') {
      return res.status(502).json({
        success: false,
        error: {
          code: 'AI_PARSE_FAILED',
          message: 'AI resume parsing did not return structured data. Please try again.',
        },
      });
    }

    // Retrieve alumni from PostgreSQL (fallback to mock dataset) for RAG matching
    let alumniList = alumniMockData;
    try {
      const dbAlumni = await prisma.user.findMany({
        where: { role: 'ALUMNI' },
        include: { alumniProfile: true },
      });
      if (dbAlumni && dbAlumni.length > 0) {
        alumniList = dbAlumni.map((item) => ({
          id: item.id,
          name: item.name,
          role: item.alumniProfile?.role || 'Software Engineer',
          title: item.alumniProfile?.role || 'Software Engineer',
          company: item.alumniProfile?.company || 'Tech Enterprise',
          skills: item.alumniProfile?.skills || [],
          bio: item.alumniProfile?.bio || '',
          availability: item.alumniProfile?.availability || 'Available for Mentorship',
        }));
      }
    } catch (e) {}

    const skillsArr = Array.isArray(parsed.skills) ? parsed.skills.filter(Boolean) : [];
    const ragQuery = `${parsed.targetRole || ''} ${skillsArr.join(' ')} ${parsed.specialization || ''}`.trim() || clippedText.slice(0, 300);
    const ragResult = await globalRAGPipeline.executeSearch(ragQuery, alumniList, 3);
    const llmSource = getLastLlmSource();

    const matches = (ragResult.matches || []).slice(0, 3).map((m) => ({
      alumniId: m.alumniId,
      name: m.name,
      role: m.role,
      company: m.company,
      matchScore: m.matchScore,
      reason: m.reason,
    }));

    return res.status(200).json({
      success: true,
      source: llmSource ? `${llmSource.provider === 'gemini' ? 'Google Gemini' : 'Local Ollama'} (${llmSource.model})` : 'ConnectEd AI',
      extractedChars: rawResumeText.length,
      data: {
        name: parsed.name || '',
        email: parsed.email || '',
        headline: parsed.headline || '',
        specialization: parsed.specialization || '',
        university: parsed.university || '',
        major: parsed.major || '',
        graduationYear: Number(parsed.graduationYear) || 2026,
        gpa: parsed.gpa ? String(parsed.gpa) : '',
        targetRole: parsed.targetRole || '',
        targetCompany: parsed.targetCompany || '',
        targetIndustry: parsed.targetIndustry || '',
        yearsOfExperience: Number(parsed.yearsOfExperience) || 0,
        skills: skillsArr,
        summary: parsed.summary || parsed.bio || '',
        bio: parsed.bio || parsed.summary || '',
        certifications: parsed.certifications || '',
        featuredProject: parsed.featuredProject || '',
        experienceHistory: parsed.experienceHistory || '',
        githubUrl: parsed.githubUrl || '',
        linkedinUrl: parsed.linkedinUrl || '',
        portfolioUrl: parsed.portfolioUrl || '',
        readinessScore: Number(parsed.readinessScore) || 72,
        matches,
      },
    });
  } catch (err) {
    next(err);
  }
}

