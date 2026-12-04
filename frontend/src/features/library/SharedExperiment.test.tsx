import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ExperimentSpecSchema, MIDLINE_SPEC } from '../../contracts/index.ts'
import { SharedExperiment } from './SharedExperiment.tsx'

vi.mock('../runner/SimulationStage.tsx', () => ({ SimulationStage: () => null }))

describe('SharedExperiment', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('mở bài mà không gửi token đăng nhập', async () => {
    const fetchMock = vi.fn(
      async (_url: string, _init?: RequestInit) =>
        new Response(JSON.stringify({ spec: ExperimentSpecSchema.parse(MIDLINE_SPEC) })),
    )
    vi.stubGlobal('fetch', fetchMock)

    render(<SharedExperiment token="abc" />)

    expect(await screen.findByRole('heading', { name: MIDLINE_SPEC.title })).toBeInTheDocument()
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/share/abc')
    expect(fetchMock.mock.calls[0]![1]?.headers).toBeUndefined()
  })

  it('báo rõ khi link hết hạn', async () => {
    vi.stubGlobal('fetch', async () => new Response('{}', { status: 404 }))
    render(<SharedExperiment token="abc" />)
    expect(await screen.findByRole('alert')).toHaveTextContent(/hết hạn/)
  })
})
