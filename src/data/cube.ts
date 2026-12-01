import { z } from 'zod';
import imgManMatters from '@/images/Gemini_Generated_Image_2ysrrt2ysrrt2ysr.png';
import imgBeBodywise from '@/images/Gemini_Generated_Image_9sij3d9sij3d9sij.png';
import imgLittleJoys from '@/images/Gemini_Generated_Image_b0brpbb0brpbb0br.png';
import imgRootLabs from '@/images/Gemini_Generated_Image_p9i6m5p9i6m5p9i6.png';

export const CubeFaceIdSchema = z.enum([
  'man-matters',
  'be-bodywise',
  'little-joys',
  'root-labs',
  'bloom',
  'how'
]);

export const CubeFaceSchema = z.object({
  id: CubeFaceIdSchema,
  name: z.string().min(1),
  descriptor: z.string().min(1),
  accent: z.string().min(1),
  motifId: z.string().min(1),
  loaderId: z.string().min(1),
  status: z.enum(['live', 'coming-soon']),
  route: z.string().startsWith('/'),
  faceTransform: z.string().min(1),
  targetYaw: z.number(),
  targetPitch: z.number(),
  image: z.string().optional()
});

export const CubeConfigSchema = z.array(CubeFaceSchema).length(6);

export type CubeFaceId = z.infer<typeof CubeFaceIdSchema>;
export type CubeFace = z.infer<typeof CubeFaceSchema>;

const RAW_CUBE_FACES: CubeFace[] = [
  {
    id: 'man-matters',
    name: 'Man Matters',
    descriptor: 'Hair and strength',
    accent: '#1f3a5f',
    motifId: 'man-matters',
    loaderId: 'man-matters',
    status: 'live',
    route: '/man-matters',
    faceTransform: 'rotateY(0deg)',
    targetYaw: 0,
    targetPitch: 0,
    image: imgManMatters
  },
  {
    id: 'be-bodywise',
    name: 'Be Bodywise',
    descriptor: 'Hair, skin and balance',
    accent: '#3b8fd9',
    motifId: 'be-bodywise',
    loaderId: 'be-bodywise',
    status: 'live',
    route: '/be-bodywise',
    faceTransform: 'rotateY(90deg)',
    targetYaw: -90,
    targetPitch: 0,
    image: imgBeBodywise
  },
  {
    id: 'little-joys',
    name: 'Little Joys',
    descriptor: 'Growing up well',
    accent: '#ffc531',
    motifId: 'little-joys',
    loaderId: 'little-joys',
    status: 'live',
    route: '/little-joys',
    faceTransform: 'rotateY(180deg)',
    targetYaw: 180,
    targetPitch: 0,
    image: imgLittleJoys
  },
  {
    id: 'root-labs',
    name: 'Root Labs',
    descriptor: 'Rooted in Ayurveda',
    accent: '#1e5b3a',
    motifId: 'root-labs',
    loaderId: 'root-labs',
    status: 'coming-soon',
    route: '/root-labs',
    faceTransform: 'rotateY(270deg)',
    targetYaw: 90,
    targetPitch: 0,
    image: imgRootLabs
  },
  {
    id: 'bloom',
    name: 'Your bloom',
    descriptor: 'Your daily streak',
    accent: '#2fb34a',
    motifId: 'bloom',
    loaderId: 'bloom',
    status: 'live',
    route: '/bloom',
    faceTransform: 'rotateX(90deg)',
    targetYaw: 0,
    targetPitch: -90
  },
  {
    id: 'how',
    name: 'How Bloom works',
    descriptor: 'Three calm steps',
    accent: '#1c7c32',
    motifId: 'how',
    loaderId: 'how',
    status: 'live',
    route: '/how',
    faceTransform: 'rotateX(-90deg)',
    targetYaw: 0,
    targetPitch: 90
  }
];

export function validateCubeConfig(raw: unknown): readonly CubeFace[] {
  const res = CubeConfigSchema.safeParse(raw);
  if (!res.success) {
    const issue = res.error.issues[0];
    throw new Error(`Invalid cube config at "${issue?.path.join('.') ?? ''}": ${issue?.message}`);
  }
  return res.data;
}

export const CUBE_FACES: readonly CubeFace[] = validateCubeConfig(RAW_CUBE_FACES);

export function getCubeFace(id: CubeFaceId): CubeFace {
  return CUBE_FACES.find((f) => f.id === id) ?? CUBE_FACES[0]!;
}
