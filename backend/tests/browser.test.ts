import { test } from 'node:test'
import { once } from 'node:events'
import { type AddressInfo } from 'node:net'
import assert from 'node:assert/strict'
import { chromium, type Page } from 'playwright-core'
import { app } from '../src/index'
import { pool } from '../src/db'
assert.equal(process.env.DB_USER, 'cgtest')
assert.equal(process.env.DB_PORT, '3318')
await import('../scripts/setup')
test('browser enquiry through Principal allocation', async () => {
  const http = app.listen(0, '127.0.0.1')
  await once(http, 'listening')
  const base = 'http://127.0.0.1:' + (http.address() as AddressInfo).port
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const pages: Page[] = []
  const errors: string[] = []
  async function tab() {
    const p = await browser.newPage({ viewport: { width: 1366, height: 820 } })
    pages.push(p)
    p.setDefaultTimeout(7500)
    p.on('dialog', (d) => d.accept())
    p.on('pageerror', (err) => errors.push(err.message))
    await p.goto(base)
    return p
  }
  const confirmedActions = new Set([
    'Submit enquiry',
    'Request correction',
    'Verify application',
    'Approve computer',
    'Start exam',
    'Submit exam',
    'Confirm allocation',
  ])
  const click = async (p: Page, name: string) => {
    await p.getByRole('button', { name, exact: true }).first().click()
    if (confirmedActions.has(name)) {
      await p
        .getByRole('dialog', { name: 'Confirm action' })
        .getByRole('button', { name: 'Confirm', exact: true })
        .click()
    }
  }
  const see = (p: Page, text: string) => p.getByText(text, { exact: false }).first().waitFor()
  async function staff(id: string, password: string) {
    const p = await tab()
    await click(p, 'Staff')
    await p.getByPlaceholder('Enter your email address').fill(id + '@nec.example')
    await p.getByPlaceholder('Enter your password').fill(password)
    await click(p, 'Sign in')
    await see(p, 'dashboard')
    return p
  }
  try {
    const mobile = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) Mobile/15E148 Safari/604.1',
    })
    mobile.setDefaultTimeout(7500)
    await mobile.goto(base)
    await mobile.getByPlaceholder('Enter your email address').fill('malini@example.com')
    await mobile.getByPlaceholder('Enter your 8-digit number').fill('76543210')
    await click(mobile, 'Sign in')
    await click(mobile, 'Menu')
    await click(mobile, 'Entrance exam')
    await see(mobile, 'Phones and tablets are blocked')
    assert.equal(await mobile.getByRole('button', { name: 'Start exam' }).isDisabled(), true)
    assert.equal(await mobile.evaluate(() => document.body.scrollWidth), 390)
    await mobile.close()
    const s = await tab()
    await click(s, 'Student enquiry form')
    const details = [
      'Riya Example',
      '2008-04-27',
      'riya@example.com',
      '9876543210',
      'Salem',
      'Tamil Nadu',
    ]
    const academics = ['Example Higher Secondary', '93', '90', '91']
    const family = [
      'Example Father',
      'Example Mother',
      'Example Guardian',
      'Technician',
      'Teacher',
      '250000',
      'Example community',
    ]
    for (const values of [details, family, academics]) {
      for (const [i, v] of values.entries()) await s.locator('form input').nth(i).fill(v)
      if (values === academics) {
        await s.getByLabel('Class 12 board').selectOption('State Board')
        await s.getByLabel('Passing year').selectOption({ index: 1 })
      }
      await click(s, 'Continue')
    }
    for (const [i, d] of ['EEE', 'CSE', 'AIDS', 'MECH'].entries())
      await s.locator('select').nth(i).selectOption(d)
    await click(s, 'Review enquiry')
    await see(s, '183.5 / 200')
    await click(s, 'Submit enquiry')
    await click(s, 'Use login details')
    await click(s, 'Sign in')
    await see(s, 'Student dashboard')
    const admin = await staff('admin', 'Admin@2027')
    await click(admin, 'Students')
    await admin.getByRole('searchbox').fill('Riya')
    await admin.getByRole('row').filter({ hasText: 'Riya' }).getByRole('cell').first().click()
    await admin.locator('textarea').fill('Recheck school')
    await click(admin, 'Request correction')
    await admin.locator('dialog').waitFor({ state: 'hidden' })
    await click(s, 'Refresh')
    await click(s, 'My application')
    await click(s, 'Correct application')
    await click(s, 'Continue')
    assert.equal(await s.getByLabel('Father’s name').inputValue(), 'Example Father')
    await click(s, 'Continue')
    await s.locator('input').first().fill('New Example Higher Secondary')
    await click(s, 'Continue')
    await click(s, 'Review enquiry')
    await click(s, 'Submit enquiry')
    await see(s, 'New Example Higher Secondary')
    await click(admin, 'Refresh')
    await admin
      .getByRole('row')
      .filter({ hasText: 'Riya' })
      .getByText('Pending', { exact: true })
      .waitFor()
    await admin.getByRole('row').filter({ hasText: 'Riya' }).getByRole('cell').first().click()
    await click(admin, 'Verify application')
    await admin.locator('dialog').waitFor({ state: 'hidden' })
    await click(s, 'Refresh')
    await click(s, 'Entrance exam')
    await click(s, 'Request computer approval')
    await see(s, 'Waiting for Admin')
    await click(admin, 'Computers')
    await click(admin, 'Refresh')
    await click(admin, 'Approve computer')
    await see(admin, 'Approved')
    await click(s, 'Refresh')
    await click(s, 'Start exam')
    await see(s, 'Question 1 of 5')
    await s.locator('button.option').nth(1).click()
    await click(s, 'Mark for review')
    await see(s, 'All answers saved')
    await click(s, 'Save and next')
    await s.reload()
    await click(s, 'Entrance exam')
    await click(s, 'Resume exam')
    await see(s, 'Remove review')
    for (const n of [0, 2, 3, 0]) {
      await click(s, 'Save and next')
      await s.locator('button.option').nth(n).click()
      await see(s, 'All answers saved')
    }
    await click(s, 'Submit exam')
    await see(s, '100 / 100')
    const principal = await staff('principal', 'Principal@2027')
    await click(principal, 'Seat allocation')
    await principal.getByRole('searchbox').fill('Riya')
    await principal.getByRole('row').filter({ hasText: 'Riya' }).getByRole('cell').first().click()
    await principal.locator('button.option').first().click()
    await click(principal, 'Confirm allocation')
    await principal.locator('dialog').waitFor({ state: 'hidden' })
    await click(s, 'Refresh')
    await see(s, 'Seat confirmed in EEE')
    assert.deepEqual(errors, [])
  } catch (e) {
    for (const [i, p] of pages.entries()) {
      await p.screenshot({ path: 'tmp/failure-' + i + '.png', fullPage: true })
      console.error((await p.locator('body').innerText()).slice(-500))
    }
    throw e
  } finally {
    await browser.close()
    http.close()
    await pool.end()
  }
})
