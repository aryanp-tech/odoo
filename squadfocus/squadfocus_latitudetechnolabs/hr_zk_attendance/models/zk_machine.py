# -*- coding: utf-8 -*-
###################################################################################
#
#    Cybrosys Technologies Pvt. Ltd.
#    Copyright (C) 2020-TODAY Cybrosys Technologies(<http://www.cybrosys.com>).
#    Author: cybrosys(<https://www.cybrosys.com>)
#
#    This program is free software: you can modify
#    it under the terms of the GNU Affero General Public License (AGPL) as
#    published by the Free Software Foundation, either version 3 of the
#    License, or (at your option) any later version.
#
#    This program is distributed in the hope that it will be useful,
#    but WITHOUT ANY WARRANTY; without even the implied warranty of
#    MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
#    GNU Affero General Public License for more details.
#
#    You should have received a copy of the GNU Affero General Public License
#    along with this program.  If not, see <http://www.gnu.org/licenses/>.
#
###################################################################################
import pytz
import sys
import datetime
import logging
import binascii
from datetime import datetime, timedelta,time

from . import zklib
from .zkconst import *
from struct import unpack
from odoo import api, fields, models
from odoo import _
from odoo.exceptions import UserError, ValidationError

_logger = logging.getLogger(__name__)
try:
    from zk import ZK, const
except ImportError:
    _logger.error("Please Install pyzk library.")

_logger = logging.getLogger(__name__)


class HrAttendance(models.Model):
    _inherit = 'hr.attendance'

    device_id = fields.Char(string='Biometric Device ID')

    @api.model
    def create(self,vals):
        if self.env.context.get('skip_biometric_gate'):
            return super(HrAttendance, self).create(vals)
        today = fields.Date.today()
        emp_obj = self.env['hr.employee'].search([('id','=',vals['employee_id'])])
        work_home = self.env['hr.leave'].search([('employee_id','=',vals['employee_id']),('request_date_from',"<=",today),('request_date_to',">=",today),('state','=','validate')])
        
        if emp_obj.working_type == 'wfo':
            if not work_home:
                if 'device_id' not in vals:
                    raise UserError(_("Please Checkin Using Biometric."))
                else:
                    result = super(HrAttendance, self).create(vals)
                    return result
        if vals.get('is_leave'):
            result = super(HrAttendance, self).create(vals)
            return result
        if vals.get('device_id'):
            if vals.get('check_in'):
                record_time = vals.get('check_in')
            else:
                record_time = vals.get('punching_time')
        else:
            if vals.get('check_in'):
                record_time = pytz.utc.localize(fields.Datetime.from_string(vals.get('check_in'))).astimezone(pytz.timezone('Asia/Kolkata'))
            else:
                record_time = vals.get('punching_time')
        if record_time:
            if type(record_time) is str:
                record_time = pytz.utc.localize(fields.Datetime.from_string(record_time)).astimezone(pytz.timezone('Asia/Kolkata'))
            record_date = record_time.date()
            start_of_day = datetime.combine(record_date, time.min)
            end_of_day = datetime.combine(record_date, time.max)
            
            first_record_today = self.env['hr.attendance'].search_count([
                ('employee_id', '=', vals["employee_id"]),
                ('check_in', '>=', start_of_day),
                ('check_in', '<=', end_of_day)
            ])
            if first_record_today == 0 and record_time.time() < time(9, 0):
                record_datetime = datetime.now(pytz.timezone('Asia/Kolkata')).combine(record_date, time(3, 30))
                vals['check_in'] = record_datetime
        result = super(HrAttendance, self).create(vals)
        return result
    
    def write(self,values):
        if self.env.context.get('skip_biometric_gate'):
            return super(HrAttendance, self).write(values)
        # now = fields.Datetime.now()
        today = fields.Date.today()
        emp_obj = self.env['hr.employee'].search([('id','=',self.employee_id.id)])
        # work_from_home = self.env['hr.leave.type'].search([('name','=','Work From Home')])
        # work_home = self.env['hr.leave'].search([('holiday_status_id','=',work_from_home.id),('date_from',"<=",now),('date_to',">=",now),('employee_id','=',self.employee_id.id),('state','=','validate')])
        work_home = self.env['hr.leave'].search([('employee_id','=',emp_obj.id),('request_date_from',"<=",today),('request_date_to',">=",today),('state','=','validate')])
        if emp_obj.working_type == 'wfo':
            if not work_home:
                if 'device_id' not in values:
                    raise UserError(_("Please Checkout Using Biometric."))
                else:
                    result = super(HrAttendance, self).write(values)
                    return result
        result = super(HrAttendance, self).write(values)            
        return result

class HrEmployee(models.Model):
    _inherit = 'hr.employee'

    working_type = fields.Selection([('wfh','Work From Home'),('wfo','Work From Office'),('wfr','Work From Rajkot')],default = 'wfh')

class MissedBiometric(models.Model):
    _name = 'miss.biometric'

    name= fields.Char('Name')
    fail_date = fields.Datetime('Missed Cron Biometric')
    status= fields.Char('status')
    ip_code  = fields.Char('IP')

class ZkMachine(models.Model):
    _name = 'zk.machine'

    name = fields.Char(string='Machine IP', required=True)
    port_no = fields.Integer(string='Port No', required=True)
    address_id = fields.Many2one('res.partner', string='Working Address')
    company_id = fields.Many2one('res.company', string='Company', default=lambda self: self.env.user.company_id.id)

    def device_connect(self, zk):
        try:
            conn = zk.connect()
            return conn
        except Exception as e:
            
            return False

    def clear_attendance(self):
        for info in self:
            try:
                machine_ip = info.name
                zk_port = info.port_no
                timeout = 30
                try:
                    zk = ZK(machine_ip, port=zk_port, timeout=timeout, password=0, force_udp=False, ommit_ping=False)
                except NameError:
                    raise UserError(_("Please install it with 'pip3 install pyzk'."))
                conn = self.device_connect(zk)
                if conn:
                    conn.enable_device()
                    clear_data = zk.get_attendance()
                    if clear_data:
                        # conn.clear_attendance()
                        self._cr.execute("""delete from zk_machine_attendance""")
                        conn.disconnect()
                        raise UserError(_('Attendance Records Deleted.'))
                    else:
                        raise UserError(_('Unable to clear Attendance log. Are you sure attendance log is not empty.'))
                else:
                    raise UserError(
                        _('Unable to connect to Attendance Device. Please use Test Connection button to verify.'))
            except:
                raise ValidationError(
                    'Unable to clear Attendance log. Are you sure attendance device is connected & record is not empty.')

    def getSizeUser(self, zk):
        """Checks a returned packet to see if it returned CMD_PREPARE_DATA,
        indicating that data packets are to be sent

        Returns the amount of bytes that are going to be sent"""
        command = unpack('HHHH', zk.data_recv[:8])[0]
        if command == CMD_PREPARE_DATA:
            size = unpack('I', zk.data_recv[8:12])[0]
            print("size", size)
            return size
        else:
            return False

    def zkgetuser(self, zk):
        """Start a connection with the time clock"""
        try:
            users = zk.get_users()
            print(users)
            return users
        except:
            return False

    @api.model
    def cron_download(self):
        machines = self.env['zk.machine'].search([])
        for machine in machines:
            machine.download_attendance()

    def download_attendance(self):
        _logger.info("++++++++++++Cron Executed++++++++++++++++++++++")
        zk_attendance = self.env['zk.machine.attendance']
        att_obj = self.env['hr.attendance']
        for info in self:
            machine_ip = info.name
            zk_port = info.port_no
            timeout = 30
            try:
                zk = ZK(machine_ip, port=zk_port, timeout=timeout, password=0, force_udp=False, ommit_ping=False)
            except NameError:
                raise UserError(_("Pyzk module not Found. Please install it with 'pip3 install pyzk'."))
            conn = self.device_connect(zk)
            if conn:
                # conn.disable_device() #Device Cannot be used during this time.
                try:
                    user = conn.get_users()
                except:
                    user = False
                try:
                    attendance = conn.get_attendance()
                except:
                    attendance = False
                if attendance:
                    local_tz = pytz.timezone('Asia/Kolkata')
                    last_rec = zk_attendance.search([], order='punching_time desc', limit=1)
                    if last_rec and last_rec.punching_time:
                        last_utc = pytz.utc.localize(fields.Datetime.from_string(last_rec.punching_time))
                        cutoff_ist = last_utc.astimezone(local_tz).replace(tzinfo=None) - timedelta(minutes=1)
                        cutoff_utc_str = fields.Datetime.to_string(
                            fields.Datetime.from_string(last_rec.punching_time) - timedelta(minutes=1)
                        )
                    else:
                        cutoff_ist = datetime(2026, 12, 1, 0, 0, 0)
                        cutoff_utc_str = '2026-11-30 18:30:00'

                    new_punches = sorted(
                        (a for a in attendance if a.timestamp >= cutoff_ist),
                        key=lambda a: a.timestamp,
                    )
                    users_map = {str(u.user_id): u for u in (user or [])}
                    existing_keys = {
                        (str(r['device_id']), fields.Datetime.to_string(r['punching_time']))
                        for r in zk_attendance.search_read(
                            [('punching_time', '>=', cutoff_utc_str)],
                            ['device_id', 'punching_time'],
                        )
                    }
                    all_emps = self.env['hr.employee'].sudo().search_read([], ['id', 'name', 'device_id'])
                    emp_by_dev = {str(e['device_id']): e['id'] for e in all_emps if e.get('device_id')}
                    emp_by_name = {(e['name'] or '').strip().lower(): e['id'] for e in all_emps if e.get('name')}

                    for each in new_punches:
                        dev_id = str(each.user_id)
                        uid = users_map.get(dev_id)
                        if not uid:
                            continue
                        atten_time_naive = datetime.strptime(each.timestamp.strftime('%Y-%m-%d %H:%M:%S'), '%Y-%m-%d %H:%M:%S')
                        utc_dt = local_tz.localize(atten_time_naive, is_dst=None).astimezone(pytz.utc)
                        atten_time = utc_dt.strftime("%Y-%m-%d %H:%M:%S")

                        if (dev_id, atten_time) in existing_keys:
                            continue

                        emp_id = emp_by_dev.get(dev_id)
                        if not emp_id:
                            emp_name = (uid.name or '').strip()
                            matched_id = emp_by_name.get(emp_name.lower()) if emp_name else None
                            if matched_id:
                                self.env['hr.employee'].sudo().browse(matched_id).write({'device_id': dev_id})
                                emp_id = matched_id
                                emp_by_dev[dev_id] = emp_id
                            else:
                                new_emp = self.env['hr.employee'].sudo().create({
                                    'device_id': dev_id,
                                    'name': emp_name or f'Employee {dev_id}',
                                })
                                emp_id = new_emp.id
                                emp_by_dev[dev_id] = emp_id
                                emp_by_name[(new_emp.name or '').strip().lower()] = emp_id
                                _logger.info("Auto-created employee '%s' with device_id: %s", new_emp.name, dev_id)

                        try:
                            zk_attendance.create({
                                'employee_id': emp_id,
                                'device_id': dev_id,
                                'attendance_type': str(each.status),
                                'punch_type': str(each.punch),
                                'punching_time': atten_time,
                                'address_id': info.address_id.id,
                            })
                            existing_keys.add((dev_id, atten_time))
                            att_var = att_obj.search([('employee_id', '=', emp_id), ('check_out', '=', False)])
                            if each.punch == 0:  # check-in
                                if not att_var:
                                    att_obj.with_context(skip_biometric_gate=True).create({
                                        'employee_id': emp_id,
                                        'check_in': atten_time,
                                        'device_id': dev_id,
                                    })
                            elif each.punch == 1:  # check-out
                                if att_var:
                                    target_att = att_var.sorted('check_in', reverse=True)[0]
                                    if atten_time >= fields.Datetime.to_string(target_att.check_in):
                                        target_att.with_context(skip_biometric_gate=True).write({
                                            'check_out': atten_time,
                                            'device_id': dev_id,
                                        })
                        except Exception:
                            pass
                    try:
                        conn.disconnect()
                    except Exception:
                        pass
                    return True
                else:
                    raise UserError(_('Unable to get the attendance log, please try again later.'))
            else:
                miss_attend=self.env['miss.biometric'].sudo().create({'name':'Biometric Failed','fail_date':fields.Datetime.now(),'ip_code':self.name})
                one_hour_ago = datetime.now() - timedelta(hours=1)
                recent_failures = self.env['miss.biometric'].search_count([('fail_date', '>=', fields.Datetime.to_string(one_hour_ago))])
                if recent_failures >= 24:
                    body = """<html lang="en">
                        <body>
                            <div>
                                </br>
                                <p>Data fetching failure ,Please check Biometric or Odoo server </p>
                                </br>
                                """
                    body += """
                                </div>
                                    <p>Thank you</p>
                                </div>
                            </body>
                                </html>"""
                    vals = { 'subject': 'Failure..Biometric Data Fetching',
                            'body_html' : body,
                            'email_from' :'hr@latitudetechnolabs.com',
                            'email_to':'hr@latitudetechnolabs.com,rashmiranjan.s@latitudetechnolabs.org,smit.p@latitudetechnolabs.org',
                            'auto_delete': False,
                                        }
                    mail_id = self.env['mail.mail'].sudo().create(vals)
                    mail_id.sudo().send()
                    for rec in self.env['miss.biometric'].search([('fail_date', '>=', fields.Datetime.to_string(one_hour_ago))]):
                        rec.sudo().unlink()
                print( "Unable to connect, please check the parameters and network connections.")
                # raise UserError(_('Unable to connect, please check the parameters and network connections.'))

    def get_sync_status(self):
        zk_attendance = self.env['zk.machine.attendance'].sudo()
        local_tz = pytz.timezone('Asia/Kolkata')
        synced_rows = zk_attendance.search_read([], ['device_id', 'punching_time'])
        synced_keys = {
            (str(r['device_id']), fields.Datetime.to_string(r['punching_time']))
            for r in synced_rows
            if r.get('device_id') and r.get('punching_time')
        }
        latest_odoo_rec = zk_attendance.search([], order='punching_time desc', limit=1)
        latest_odoo_punch = (
            fields.Datetime.to_string(latest_odoo_rec.punching_time)
            if latest_odoo_rec and latest_odoo_rec.punching_time
            else False
        )

        now_ist = datetime.now(local_tz)
        results = []
        machines = self if self else self.env['zk.machine'].sudo().search([])
        for info in machines:
            item = {
                'id': info.id,
                'ip': info.name,
                'port': info.port_no,
                'connected': False,
                'total_users': 0,
                'total_on_machine': 0,
                'synced_to_odoo': len(synced_keys),
                'remaining_not_synced': 0,
                'remaining_this_month': 0,
                'latest_device_punch': False,
                'latest_odoo_punch': latest_odoo_punch,
                'unsynced_punches': [],
                'error': False,
            }
            try:
                zk = ZK(info.name, port=info.port_no, timeout=30, password=0, force_udp=False, ommit_ping=False)
                conn = zk.connect()
                if conn:
                    item['connected'] = True
                    users_map = {}
                    try:
                        users = conn.get_users() or []
                        item['total_users'] = len(users)
                        users_map = {str(u.user_id): (u.name or '').strip() for u in users}
                    except Exception:
                        pass
                    try:
                        att_list = conn.get_attendance() or []
                    except Exception:
                        att_list = []
                    item['total_on_machine'] = len(att_list)
                    if att_list:
                        latest_ts = max(a.timestamp for a in att_list)
                        item['latest_device_punch'] = latest_ts.strftime('%Y-%m-%d %H:%M:%S')
                        rem_total = 0
                        rem_month = 0
                        unsynced_list = []
                        for a in sorted(att_list, key=lambda x: x.timestamp, reverse=True):
                            naive = datetime.strptime(a.timestamp.strftime('%Y-%m-%d %H:%M:%S'), '%Y-%m-%d %H:%M:%S')
                            utc_str = local_tz.localize(naive, is_dst=None).astimezone(pytz.utc).strftime('%Y-%m-%d %H:%M:%S')
                            if (str(a.user_id), utc_str) not in synced_keys:
                                rem_total += 1
                                if a.timestamp.year == now_ist.year and a.timestamp.month == now_ist.month:
                                    rem_month += 1
                                if len(unsynced_list) < 50:
                                    unsynced_list.append({
                                        'user_id': str(a.user_id),
                                        'name': users_map.get(str(a.user_id)) or f'Device #{a.user_id}',
                                        'timestamp': a.timestamp.strftime('%Y-%m-%d %H:%M:%S'),
                                        'punch': 'Check-Out' if a.punch == 1 else 'Check-In',
                                    })
                        item['remaining_not_synced'] = rem_total
                        item['remaining_this_month'] = rem_month
                        item['unsynced_punches'] = unsynced_list
                    try:
                        conn.disconnect()
                    except Exception:
                        pass
                else:
                    item['error'] = 'Unable to connect to biometric device'
            except Exception as e:
                item['error'] = str(e)
            results.append(item)
        return results
