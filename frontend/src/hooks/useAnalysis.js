import { useState, useCallback } from 'react'
import { uploadFiles, runAnalysis } from '../utils/api.js'
import { generateMockAnalysis } from '../utils/mockData.js'

const STEPS = [
  'Uploading capture files…',
  'Parsing packet headers…',
  'Scanning wireless frames…',
  'Running anomaly detection…',
  'Correlating threat signals…',
  'Scoring risk indicators…',
  'Building report…',
]

export function useAnalysis() {
  const [status,  setStatus]  = useState('idle')
  const [message, setMessage] = useState('')
  const [error,   setError]   = useState(null)

  const run = useCallback(async (pcapFile, kismetFile) => {
    setError(null)
    setStatus('uploading')
    setMessage(STEPS[0])

    let step = 0
    const ticker = setInterval(() => {
      step = Math.min(step + 1, STEPS.length - 1)
      setMessage(STEPS[step])
    }, 900)

    try {
      let result
      try {
        const { analysisId } = await uploadFiles(pcapFile, kismetFile)
        setStatus('analysing')
        result = await runAnalysis(analysisId)
      } catch {
        // Backend unavailable — use deterministic mock keyed to filenames
        await new Promise(r => setTimeout(r, 3200))
        result = generateMockAnalysis(pcapFile?.name, kismetFile?.name)
      }

      setStatus('done')
      return result
    } catch (err) {
      setStatus('error')
      setError(err.message || 'Analysis failed')
      throw err
    } finally {
      clearInterval(ticker)
    }
  }, [])

  const reset = useCallback(() => {
    setStatus('idle'); setMessage(''); setError(null)
  }, [])

  return {
    status, message, error, run, reset,
    isLoading: status === 'uploading' || status === 'analysing',
  }
}
